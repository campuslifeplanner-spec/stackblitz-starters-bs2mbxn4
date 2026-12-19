import { COOKIE_SESSION, parseCookies, validSession } from './lib/google-auth.mjs';

export const config = {
  runtime: 'nodejs',
  matcher: ['/', '/index.html'],
};

export default function middleware(request) {
  try {
    const cookies = parseCookies(request.headers.get('cookie') || '');
    if (validSession(cookies[COOKIE_SESSION])) {
      return;
    }
  } catch {
    // Treat malformed cookies as unauthenticated.
  }

  const loginUrl = new URL('/login.html', request.url);
  return new Response(null, {
    status: 302,
    headers: {
      Location: loginUrl.toString(),
      'Cache-Control': 'no-store, private',
      'Referrer-Policy': 'no-referrer',
    },
  });
}
