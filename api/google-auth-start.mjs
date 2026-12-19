import {
  COOKIE_STATE,
  cookie,
  env,
  redirect,
  stateValue,
} from '../lib/google-auth.mjs';

const PREVIEW_ORIGIN = 'https://campus-life-planner-htdbxmirm-campus-life-planner.vercel.app';

export async function GET(request) {
  try {
    const requestUrl = new URL(request.url);
    if (requestUrl.origin !== PREVIEW_ORIGIN) {
      return redirect(`${PREVIEW_ORIGIN}/api/google-auth-start`);
    }

    const state = stateValue();
    const redirectUri = `${PREVIEW_ORIGIN}/api/google-auth-callback`;

    const params = new URLSearchParams({
      client_id: env('GOOGLE_CLIENT_ID'),
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email https://www.googleapis.com/auth/drive.file',
      access_type: 'offline',
      prompt: 'consent select_account',
      include_granted_scopes: 'true',
      state,
    });

    return redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`, {
      'set-cookie': cookie(COOKIE_STATE, state, 600),
    });
  } catch (error) {
    return new Response(
      `Google connection is not configured: ${error.message}`,
      { status: 500 }
    );
  }
}