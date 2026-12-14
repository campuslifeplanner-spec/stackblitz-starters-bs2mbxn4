import { COOKIE_SESSION, cookie, json } from '../lib/google-auth.mjs';

export async function POST(request) {
  return json({ success: true }, 200, {
    'set-cookie': cookie(COOKIE_SESSION, '', 0),
  });
}
