import { put } from '@vercel/blob';
import {
  COOKIE_STATE,
  COOKIE_SESSION,
  TOKEN_KEY,
  env,
  parseCookies,
  validState,
  encrypt,
  makeSession,
  cookie,
  redirect,
} from '../lib/google-auth.mjs';

const PREVIEW_ORIGIN = 'https://campus-life-planner-htdbxmirm-campus-life-planner.vercel.app';

export async function GET(request) {
  try {
    const url = new URL(request.url);
    if (url.origin !== PREVIEW_ORIGIN) {
      return redirect(`${PREVIEW_ORIGIN}${url.pathname}${url.search}`);
    }
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const error = url.searchParams.get('error');
    const redirectUri = `${PREVIEW_ORIGIN}/api/google-auth-callback`;

    if (error) {
      return redirect('/?google_drive=error');
    }

    const cookies = parseCookies(request.headers.get('cookie') || '');

    if (
      !code ||
      !state ||
      !validState(state) ||
      !cookies[COOKIE_STATE] ||
      cookies[COOKIE_STATE] !== state
    ) {
      return new Response('Invalid Google authorization state.', {
        status: 400,
      });
    }

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: env('GOOGLE_CLIENT_ID'),
        client_secret: env('GOOGLE_CLIENT_SECRET'),
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    
const tokens = await tokenResponse.json().catch(() => ({}));

if (!tokenResponse.ok) {
  console.error('Google token exchange failed:', {
    status: tokenResponse.status,
    error: tokens.error,
    description: tokens.error_description
  });

  throw new Error(
    `Google token exchange failed (${tokenResponse.status}): ${tokens.error || 'unknown_error'}`
  );
}

if (!tokens.id_token || !tokens.refresh_token) {
  console.error('Google tokens missing:', {
    idTokenPresent: Boolean(tokens.id_token),
    refreshTokenPresent: Boolean(tokens.refresh_token)
  });

  throw new Error(
    `Incomplete Google response. ID token: ${Boolean(tokens.id_token)}. Refresh token: ${Boolean(tokens.refresh_token)}.`
  );
}

    const verifyResponse = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(
        tokens.id_token
      )}`
    );

    const identity = await verifyResponse.json();

    if (
      !verifyResponse.ok ||
      identity.aud !== env('GOOGLE_CLIENT_ID') ||
      identity.email_verified !== 'true' ||
      identity.email?.toLowerCase() !==
        env('GOOGLE_ALLOWED_EMAIL').toLowerCase()
    ) {
      throw new Error('Google account is not authorized.');
    }

    await put(TOKEN_KEY, encrypt(tokens.refresh_token), {
      access: 'private',
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: 'application/json',
    });

    return redirect('/?google_drive=connected', {
      'set-cookie': [
        cookie(COOKIE_SESSION, makeSession(), 2592000),
        cookie(COOKIE_STATE, '', 0),
      ],
    });
  } catch (error) {
    return new Response(`Google authorization failed: ${error.message}`, {
      status: 500,
    });
  }
}
