// JLn AgriHub image upload function (Neon Functions, no dependencies).
// POST raw image bytes with "Authorization: Bearer <Neon Auth JWT>".
// Saves to the public "media" bucket and returns { url }.
import crypto from 'node:crypto';

const BUCKET = 'media';
const MAX_BYTES = 3 * 1024 * 1024;
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const KINDS = new Set(['product', 'profile', 'cover', 'article']);

let jwksCache = { at: 0, keys: [] };

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Upload-Kind',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...cors(origin) } });
}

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

function hmac(key, str) { return crypto.createHmac('sha256', key).update(str).digest(); }
function sha256hex(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }

async function putObject(key, body, contentType) {
  const endpoint = new URL(process.env.AWS_ENDPOINT_URL_S3);
  const region = process.env.AWS_REGION || 'us-east-1';
  const path = '/' + BUCKET + '/' + key.split('/').map(encodeURIComponent).join('/');
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const date = amzDate.slice(0, 8);
  const payloadHash = sha256hex(body);
  const headers = {
    'content-type': contentType,
    host: endpoint.host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };
  const signedHeaders = Object.keys(headers).sort().join(';');
  const canonicalHeaders = Object.keys(headers).sort().map((h) => h + ':' + headers[h] + '\n').join('');
  const canonicalRequest = ['PUT', path, '', canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const scope = date + '/' + region + '/s3/aws4_request';
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256hex(canonicalRequest)].join('\n');
  let k = hmac('AWS4' + process.env.AWS_SECRET_ACCESS_KEY, date);
  k = hmac(k, region); k = hmac(k, 's3'); k = hmac(k, 'aws4_request');
  const signature = crypto.createHmac('sha256', k).update(stringToSign).digest('hex');
  const auth = 'AWS4-HMAC-SHA256 Credential=' + process.env.AWS_ACCESS_KEY_ID + '/' + scope + ', SignedHeaders=' + signedHeaders + ', Signature=' + signature;
  const res = await fetch(endpoint.origin + path, {
    method: 'PUT',
    headers: { 'Content-Type': contentType, 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDate, Authorization: auth },
    body,
  });
  if (!res.ok) throw new Error('storage ' + res.status + ' ' + (await res.text()).slice(0, 200));
  return endpoint.origin + path;
}

export default {
  async fetch(request) {
    const origin = request.headers.get('origin');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method === 'GET') return json({ ok: true, service: 'jln-agrihub-upload' }, 200, origin);
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, origin);
    try {
      const authz = request.headers.get('authorization') || '';
      const token = authz.startsWith('Bearer ') ? authz.slice(7) : '';
      const user = token ? await verifyJwt(token) : null;
      if (!user) return json({ error: 'Please sign in to upload images' }, 401, origin);
      const type = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      const ext = TYPES[type];
      if (!ext) return json({ error: 'Only JPEG, PNG or WebP images are allowed' }, 415, origin);
      const kind = (request.headers.get('x-upload-kind') || 'product').toLowerCase();
      if (!KINDS.has(kind)) return json({ error: 'Unknown upload type' }, 400, origin);
      const body = Buffer.from(await request.arrayBuffer());
      if (!body.length) return json({ error: 'Empty file' }, 400, origin);
      if (body.length > MAX_BYTES) return json({ error: 'Image is larger than 3 MB' }, 413, origin);
      const safeSub = String(user.sub).replace(/[^a-zA-Z0-9-]/g, '');
      const key = kind + '/' + safeSub + '/' + Date.now().toString(36) + '-' + crypto.randomBytes(6).toString('hex') + '.' + ext;
      const url = await putObject(key, body, type);
      return json({ url, key }, 200, origin);
    } catch (err) {
      console.error('upload failed', err);
      return json({ error: 'Upload failed, please try again' }, 500, origin);
    }
  },
};
