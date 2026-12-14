import { COOKIE_STATE, cookie, env, redirect, stateValue } from './_google-auth.mjs';

export default async () => {
  try {
    const state = stateValue();
    const params = new URLSearchParams({
      client_id: env('GOOGLE_CLIENT_ID'),
      redirect_uri: env('GOOGLE_REDIRECT_URI'),
      response_type: 'code',
      scope: 'openid email https://www.googleapis.com/auth/drive.file',
      access_type: 'offline',
      prompt: 'consent select_account',
      include_granted_scopes: 'true',
      state
    });
    return redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`, { 'set-cookie': cookie(COOKIE_STATE, state, 600) });
  } catch (error) {
    return new Response(`Google connection is not configured: ${error.message}`, { status: 500, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  }
};
