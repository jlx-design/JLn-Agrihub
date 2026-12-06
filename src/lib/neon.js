import { createClient } from '@neon/neon-js';
import { NEON_DATABASE_URL, UPLOAD_URL } from './config';

export const neon = createClient(NEON_DATABASE_URL, { auth: { allowAnonymous: true } });
export const auth = neon.auth;

// Run a Data API query and throw a readable error on failure.
export async function q(promise) {
  const { data, error } = await promise;
  if (error) throw new Error(cleanError(error.message || error.details || 'Something went wrong'));
  return data;
}

export function cleanError(msg) {
  if (!msg) return 'Something went wrong';
  const m = String(msg);
  if (/JWT|token/i.test(m) && /expired|invalid/i.test(m)) return 'Your session has expired. Please sign in again.';
  if (/violates check constraint/i.test(m)) return 'Some details are not valid. Please check the form.';
  if (/row-level security|permission denied/i.test(m)) return 'You do not have permission to do that.';
  if (/duplicate key/i.test(m)) return 'This already exists.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'No connection. Check your internet and try again.';
  return m.replace(/^.*?ERROR:\s*/i, '');
}

export async function getToken() {
  const res = await auth.getSession();
  return res?.data?.session?.token || null;
}

// Resize an image in the browser, then upload it to JLn AgriHub storage.
export async function uploadImage(file, kind = 'product', maxSize = 1280) {
  if (!file || !/^image\//.test(file.type)) throw new Error('Please choose an image file');
  const blob = await shrink(file, maxSize);
  const token = await getToken();
  if (!token) throw new Error('Please sign in to upload images');
  const res = await fetch(UPLOAD_URL, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': blob.type, 'X-Upload-Kind': kind },
    body: blob,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Upload failed');
  return body.url;
}

async function shrink(file, maxSize) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
    const webp = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.82));
    if (webp && webp.type === 'image/webp') return webp;
    return await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
  } catch {
    if (file.size > 3 * 1024 * 1024) throw new Error('Image is larger than 3 MB');
    return file;
  }
}
