import { GUARD_URL } from './config';
import { auth, getToken, neon } from './neon';

// Call the security guard function. Returns { ok, status, data }.
export async function guard(op, body = {}, withToken = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (withToken) {
    const tk = await getToken();
    if (tk) headers.Authorization = 'Bearer ' + tk;
  }
  let res;
  try {
    res = await fetch(GUARD_URL, { method: 'POST', headers, body: JSON.stringify({ op, ...body }) });
  } catch {
    return { ok: false, status: 0, data: { error: 'No connection. Check your internet and try again.' }, offline: true };
  }
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function isAdminVerified() {
  try {
    const r = await neon.rpc('admin_2fa_ok');
    return r?.data === true;
  } catch { return false; }
}
