// JLn AgriHub security guard (Neon Function, no dependencies).
//  - login:   server-side password check with a 5-attempt / 15-minute lockout
//  - otp_send / otp_verify: email one-time code for the admin (second step)
// Secrets (DB_URL, ADMIN_EMAIL) come from the function environment.
import crypto from 'node:crypto';

const AUTH = process.env.NEON_AUTH_BASE_URL;
const ORIGIN = 'https://jlx-design.github.io';
const MAX_FAILS = 5;
const LOCK_MIN = 15;
const ADMIN_SESSION_HOURS = 12;
const ALLOWED = new Set(['https://jlx-design.github.io']);

let jwksCache = { at: 0, keys: [] };

function b64url(input) {
  return Buffer.from(input.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

async function getKeys(force) {
  if (!force && jwksCache.keys.length && Date.now() - jwksCache.at < 10 * 60 * 1000) return jwksCache.keys;
  const res = await fetch(process.env.NEON_AUTH_JWKS_URL);
  if (!res.ok) throw new Error('jwks');
  const data = await res.json();
  jwksCache = { at: Date.now(), keys: data.keys || [] };
  return jwksCache.keys;
}

async function verifyJwt(token) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const header = JSON.parse(b64url(parts[0]).toString('utf8'));
  const payload = JSON.parse(b64url(parts[1]).toString('utf8'));
  let keys = await getKeys(false);
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) { keys = await getKeys(true); jwk = keys.find((k) => k.kid === header.kid); }
  if (!jwk) return null;
  const key = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const data = Buffer.from(parts[0] + '.' + parts[1]);
  const sig = b64url(parts[2]);
  let ok = false;
  if (header.alg === 'EdDSA') ok = crypto.verify(null, data, key, sig);
  else if (header.alg === 'ES256') ok = crypto.verify('sha256', data, { key, dsaEncoding: 'ieee-p1363' }, sig);
  else if (header.alg === 'RS256') ok = crypto.verify('sha256', data, key, sig);
  if (!ok) return null;
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < now - 30) return null;
  if (!payload.sub) return null;
  return payload;
}


function cors(origin) {
  const o = ALLOWED.has(origin) ? origin : 'https://jlx-design.github.io';
  return {
    'Access-Control-Allow-Origin': o,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}
function json(body, status, origin) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(origin) } });
}

// SQL over HTTP (no driver needed).
async function sql(query, params = []) {
  const u = new URL(process.env.DB_URL);
  const res = await fetch('https://' + u.hostname + '/sql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Neon-Connection-String': process.env.DB_URL },
    body: JSON.stringify({ query, params }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error('db ' + res.status + ' ' + (data.message || ''));
  return data.rows || [];
}

async function authPost(path, payload) {
  const res = await fetch(AUTH + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function lockState(email) {
  const r = await sql('select fails, locked_until from public.login_guard where email=$1', [email]);
  const row = r[0];
  if (row && row.locked_until && new Date(row.locked_until) > new Date()) return { locked: true, until: row.locked_until };
  return { locked: false };
}

async function recordFail(email) {
  const r = await sql(
    `insert into public.login_guard (email, fails, first_fail) values ($1, 1, now())
     on conflict (email) do update set
       fails = case when public.login_guard.first_fail < now() - interval '${LOCK_MIN} minutes' or (public.login_guard.locked_until is not null and public.login_guard.locked_until < now()) then 1 else public.login_guard.fails + 1 end,
       first_fail = case when public.login_guard.first_fail < now() - interval '${LOCK_MIN} minutes' or (public.login_guard.locked_until is not null and public.login_guard.locked_until < now()) then now() else public.login_guard.first_fail end,
       locked_until = null
     returning fails`, [email]);
  const fails = r[0].fails;
  if (fails >= MAX_FAILS) {
    await sql(`update public.login_guard set locked_until = now() + interval '${LOCK_MIN} minutes' where email=$1`, [email]);
    // Also block the direct sign-in endpoint for the same period.
    await sql(`update neon_auth."user" set banned = true, "banReason" = 'Too many failed sign-in attempts', "banExpires" = now() + interval '${LOCK_MIN} minutes' where lower(email) = $1`, [email]);
  }
  return fails;
}

async function login(body) {
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!emailRe.test(email) || !password || password.length > 256) return { status: 400, body: { error: 'Enter a valid email and password.' } };
  const st = await lockState(email);
  if (st.locked) return { status: 429, body: { error: 'Too many failed attempts. Try again in ' + LOCK_MIN + ' minutes.', locked: true, until: st.until } };
  const r = await authPost('/sign-in/email', { email, password });
  if (r.ok) {
    await sql('delete from public.login_guard where email=$1', [email]);
    // Lift a lock-ban that was set by this guard.
    await sql(`update neon_auth."user" set banned = false, "banReason" = null, "banExpires" = null where lower(email)=$1 and "banReason" = 'Too many failed sign-in attempts'`, [email]);
    return { status: 200, body: { ok: true } };
  }
  if (r.status === 403 && /ban/i.test(JSON.stringify(r.data))) return { status: 429, body: { error: 'Too many failed attempts. Try again in ' + LOCK_MIN + ' minutes.', locked: true } };
  if (r.status === 429) return { status: 429, body: { error: 'Too many requests. Please wait a moment.' } };
  const fails = await recordFail(email);
  const left = Math.max(0, MAX_FAILS - fails);
  if (left === 0) return { status: 429, body: { error: 'Too many failed attempts. Try again in ' + LOCK_MIN + ' minutes.', locked: true } };
  return { status: 401, body: { error: 'Wrong email or password. ' + left + (left === 1 ? ' attempt' : ' attempts') + ' left.', left } };
}

async function adminUser(request) {
  const authz = request.headers.get('authorization') || '';
  const token = authz.startsWith('Bearer ') ? authz.slice(7) : '';
  const user = token ? await verifyJwt(token) : null;
  if (!user) return null;
  const rows = await sql('select id, lower(email) as email from neon_auth."user" where id = $1::uuid', [String(user.sub)]);
  const row = rows[0];
  if (!row || row.email !== String(process.env.ADMIN_EMAIL || '').toLowerCase()) return { notAdmin: true };
  return row;
}

async function otpSend(request) {
  const me = await adminUser(request);
  if (!me) return { status: 401, body: { error: 'Please sign in first.' } };
  if (me.notAdmin) return { status: 403, body: { error: 'Not an administrator.' } };
  const s = await sql('select locked_until, last_sent from public.admin_2fa where user_id=$1::uuid', [me.id]);
  const row = s[0];
  if (row && row.locked_until && new Date(row.locked_until) > new Date()) return { status: 429, body: { error: 'Too many wrong codes. Try again later.', locked: true } };
  if (row && row.last_sent && Date.now() - new Date(row.last_sent).getTime() < 45000) return { status: 429, body: { error: 'Please wait a minute before asking for another code.' } };
  await sql(`insert into public.admin_2fa (user_id, last_sent, fails) values ($1::uuid, now(), 0)
             on conflict (user_id) do update set last_sent = now(), fails = 0, updated_at = now()`, [me.id]);
  const r = await authPost('/email-otp/send-verification-otp', { email: me.email, type: 'sign-in' });
  if (!r.ok) { console.error('otp send failed', r.status, JSON.stringify(r.data).slice(0, 300)); return { status: 502, body: { error: 'Could not send the code. Please try again.' } }; }
  return { status: 200, body: { ok: true } };
}

async function otpVerify(request, body) {
  const me = await adminUser(request);
  if (!me) return { status: 401, body: { error: 'Please sign in first.' } };
  if (me.notAdmin) return { status: 403, body: { error: 'Not an administrator.' } };
  const code = String(body.code || '').replace(/\s/g, '');
  if (!/^\d{4,10}$/.test(code)) return { status: 400, body: { error: 'Enter the code from your email.' } };
  const s = await sql('select fails, locked_until from public.admin_2fa where user_id=$1::uuid', [me.id]);
  const row = s[0];
  if (row && row.locked_until && new Date(row.locked_until) > new Date()) return { status: 429, body: { error: 'Too many wrong codes. Try again later.', locked: true } };
  const r = await authPost('/email-otp/check-verification-otp', { email: me.email, otp: code, type: 'sign-in' });
  if (r.ok && (r.data.success === true || r.data.valid === true || r.data.status === true || r.data === true)) {
    await sql(`update public.admin_2fa set verified_until = now() + interval '${ADMIN_SESSION_HOURS} hours', fails = 0, locked_until = null, updated_at = now() where user_id=$1::uuid`, [me.id]);
    return { status: 200, body: { ok: true } };
  }
  const f = await sql(`update public.admin_2fa set fails = fails + 1, updated_at = now() where user_id=$1::uuid returning fails`, [me.id]);
  const fails = f[0] ? f[0].fails : 1;
  if (fails >= MAX_FAILS) {
    await sql(`update public.admin_2fa set locked_until = now() + interval '${LOCK_MIN} minutes', verified_until = null where user_id=$1::uuid`, [me.id]);
    return { status: 429, body: { error: 'Too many wrong codes. Try again in ' + LOCK_MIN + ' minutes.', locked: true } };
  }
  return { status: 401, body: { error: 'That code is not right or has expired. ' + (MAX_FAILS - fails) + ' attempts left.' } };
}

async function otpEnd(request) {
  const me = await adminUser(request);
  if (!me || me.notAdmin) return { status: 200, body: { ok: true } };
  await sql('update public.admin_2fa set verified_until = null where user_id=$1::uuid', [me.id]);
  return { status: 200, body: { ok: true } };
}

export default {
  async fetch(request) {
    const origin = request.headers.get('origin');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method === 'GET') return json({ ok: true, service: 'jln-agrihub-guard' }, 200, origin);
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, origin);
    if (origin && !ALLOWED.has(origin)) return json({ error: 'Not allowed' }, 403, origin);
    try {
      const text = await request.text();
      if (text.length > 2000) return json({ error: 'Too large' }, 413, origin);
      const body = text ? JSON.parse(text) : {};
      let out;
      if (body.op === 'login') out = await login(body);
      else if (body.op === 'otp_send') out = await otpSend(request);
      else if (body.op === 'otp_verify') out = await otpVerify(request, body);
      else if (body.op === 'otp_end') out = await otpEnd(request);
      else out = { status: 400, body: { error: 'Unknown request' } };
      return json(out.body, out.status, origin);
    } catch (err) {
      console.error('guard failed', err);
      return json({ error: 'Something went wrong. Please try again.' }, 500, origin);
    }
  },
};
