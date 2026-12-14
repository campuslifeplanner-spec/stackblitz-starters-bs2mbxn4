import { get } from '@vercel/blob';
import {
  COOKIE_SESSION,
  TOKEN_KEY,
  parseCookies,
  validSession,
  decrypt,
  env,
  json,
} from '../lib/google-auth.mjs';

export async function POST(request) {
  try {
    const cookies = parseCookies(request.headers.get('cookie') || '');
    const session = cookies[COOKIE_SESSION];

    if (!validSession(session)) {
      return json({ error: 'Google Drive is not connected.' }, 401);
    }

    const stored = await get(TOKEN_KEY, { access: 'private' });

    if (!stored || stored.statusCode !== 200 || !stored.stream) {
      return json({ error: 'Google Drive token not found.' }, 401);
    }

    const encryptedToken = await new Response(stored.stream).text();
    const refreshToken = decrypt(encryptedToken);

    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: env('GOOGLE_CLIENT_ID'),
        client_secret: env('GOOGLE_CLIENT_SECRET'),
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });

    const result = await response.json();

    if (!response.ok || !result.access_token) {
      return json({ error: 'Could not refresh Google Drive access.' }, 401);
    }

    return json({
      access_token: result.access_token,
      expires_in: result.expires_in || 3600,
    });
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}
