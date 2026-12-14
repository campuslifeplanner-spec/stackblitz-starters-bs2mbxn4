import { createHmac, randomBytes, createCipheriv, createDecipheriv, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';

export const COOKIE_STATE = 'clp_oauth_state';
export const COOKIE_SESSION = 'clp_google_session';
export const STORE_NAME = 'campus-life-planner-private-auth';
export const TOKEN_KEY = 'google-refresh-token.enc';

export function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing Netlify environment variable: ${name}`);
  return value;
}
export function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map(v => v.trim()).filter(Boolean).map(v => {
    const i = v.indexOf('='); return [decodeURIComponent(v.slice(0, i)), decodeURIComponent(v.slice(i + 1))];
  }));
}
export function sign(value) {
  return createHmac('sha256', env('CLP_SESSION_SECRET')).update(value).digest('base64url');
}
export function safeEqual(a, b) {
  const aa = Buffer.from(String(a)); const bb = Buffer.from(String(b));
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}
export function cookie(name, value, maxAge, extra = '') {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}${extra ? `; ${extra}` : ''}`;
}
export function stateValue() {
  const payload = `${Date.now()}.${randomBytes(24).toString('base64url')}`;
  return `${payload}.${sign(payload)}`;
}
export function validState(state) {
  if (!state || typeof state !== 'string') return false;
  const parts = state.split('.'); if (parts.length !== 3) return false;
  const [time, nonce, signature] = parts; const timestamp = Number(time);
  if (!Number.isFinite(timestamp) || Date.now() - timestamp > 10 * 60 * 1000 || timestamp > Date.now() + 60_000 || !nonce) return false;
  return safeEqual(sign(`${time}.${nonce}`), signature);
}
export function makeSession() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 30 * 24 * 60 * 60 * 1000, nonce: randomBytes(18).toString('base64url') })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}
export function validSession(value) {
  if (!value || typeof value !== 'string') return false;
  const i = value.lastIndexOf('.'); if (i < 1) return false;
  const payload = value.slice(0, i), signature = value.slice(i + 1);
  if (!safeEqual(sign(payload), signature)) return false;
  try { const data = JSON.parse(Buffer.from(payload, 'base64url').toString()); return Number(data.exp) > Date.now(); } catch { return false; }
}
export function encrypt(text) {
  const key = Buffer.from(env('CLP_TOKEN_ENCRYPTION_KEY'), 'base64');
  if (key.length !== 32) throw new Error('CLP_TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key.');
  const iv = randomBytes(12); const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return JSON.stringify({ v: 1, iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: encrypted.toString('base64') });
}
export function decrypt(payload) {
  const key = Buffer.from(env('CLP_TOKEN_ENCRYPTION_KEY'), 'base64');
  if (key.length !== 32) throw new Error('CLP_TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key.');
  const item = JSON.parse(payload); if (item.v !== 1) throw new Error('Unsupported encrypted token version.');
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(item.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(item.tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(item.data, 'base64')), decipher.final()]).toString('utf8');
}
export function authStore() { return getStore(STORE_NAME); }
export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
}
export function redirect(url, headers = {}) { const h = new Headers({ location: url, 'cache-control': 'no-store' }); for (const [key, value] of Object.entries(headers)) { if (Array.isArray(value)) value.forEach(v => h.append(key, v)); else h.set(key, value); } return new Response(null, { status: 302, headers: h }); }
