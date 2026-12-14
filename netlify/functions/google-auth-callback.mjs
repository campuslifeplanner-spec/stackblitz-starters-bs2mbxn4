import { COOKIE_SESSION, COOKIE_STATE, authStore, cookie, encrypt, env, parseCookies, redirect, validState, makeSession, json } from './_google-auth.mjs';

export default async (request) => {
  const url = new URL(request.url);
  const cookies = parseCookies(request.headers.get('cookie') || '');
  const state = url.searchParams.get('state') || '';
  const clearState = `${COOKIE_STATE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
  try {
    if (url.searchParams.has('error')) return redirect('/?google_drive=cancelled', { 'set-cookie': [clearState, `${COOKIE_SESSION}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`] });
    if (!validState(state) || state !== cookies[COOKIE_STATE]) return new Response('Google authorization state check failed. Please start the connection again.', { status: 400, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'set-cookie': clearState } });
    const code = url.searchParams.get('code'); if (!code) return new Response('Google did not return an authorization code.', { status: 400, headers: { 'set-cookie': clearState } });
    const body = new URLSearchParams({ code, client_id: env('GOOGLE_CLIENT_ID'), client_secret: env('GOOGLE_CLIENT_SECRET'), redirect_uri: env('GOOGLE_REDIRECT_URI'), grant_type: 'authorization_code' });
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body });
    const tokens = await tokenResponse.json();
    if (!tokenResponse.ok) throw new Error(tokens.error_description || tokens.error || 'Google token exchange failed.');
    if (!tokens.refresh_token) throw new Error('Google did not return a refresh token. Revoke the previous Campus Life Planner grant in the Google account and connect again.');
    const infoResponse = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(tokens.id_token || '')}`);
    const identity = await infoResponse.json();
    const allowed = env('GOOGLE_ALLOWED_EMAIL').toLowerCase();
    if (!infoResponse.ok || identity.aud !== env('GOOGLE_CLIENT_ID') || String(identity.email || '').toLowerCase() !== allowed || !(identity.email_verified === 'true' || identity.email_verified === true)) {
      throw new Error(`Please authorize with the approved Google account (${allowed}).`);
    }
    await authStore().set('google-refresh-token.enc', encrypt(tokens.refresh_token), { metadata: { account: allowed, updatedAt: new Date().toISOString() } });
    return redirect('/?google_drive=connected', { 'set-cookie': [clearState, cookie(COOKIE_SESSION, makeSession(), 30 * 24 * 60 * 60)] });
  } catch (error) {
    return new Response(`Could not complete Google connection: ${error.message}`, { status: 400, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'set-cookie': clearState } });
  }
};
