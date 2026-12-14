import { COOKIE_SESSION, authStore, decrypt, env, json, parseCookies, validSession } from './_google-auth.mjs';

export default async (request) => {
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, { allow: 'POST' });
  const origin = request.headers.get('origin');
  const fetchSite = request.headers.get('sec-fetch-site');
  if (!origin || origin !== new URL(request.url).origin || (fetchSite && fetchSite !== 'same-origin')) return json({ error: 'Request origin was not accepted.' }, 403);
  const cookies = parseCookies(request.headers.get('cookie') || '');
  if (!validSession(cookies[COOKIE_SESSION])) return json({ error: 'Google Drive session expired. Reconnect Google Drive in Settings.' }, 401);
  try {
    const encrypted = await authStore().get('google-refresh-token.enc', { consistency: 'strong' });
    if (!encrypted) return json({ error: 'Google Drive has not been connected yet.' }, 401);
    const refreshToken = decrypt(encrypted);
    const body = new URLSearchParams({ client_id: env('GOOGLE_CLIENT_ID'), client_secret: env('GOOGLE_CLIENT_SECRET'), refresh_token: refreshToken, grant_type: 'refresh_token' });
    const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body });
    const result = await response.json();
    if (!response.ok || !result.access_token) return json({ error: result.error === 'invalid_grant' ? 'Google authorization expired or was revoked. Reconnect Google Drive in Settings.' : 'Google could not refresh the Drive connection.' }, 401);
    return json({ access_token: result.access_token, expires_in: result.expires_in || 3600 });
  } catch (error) {
    return json({ error: error.message || 'Could not obtain a Google Drive access token.' }, 500);
  }
};
