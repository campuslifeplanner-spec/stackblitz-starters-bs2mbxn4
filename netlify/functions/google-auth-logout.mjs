import { COOKIE_SESSION, json } from './_google-auth.mjs';
export default async () => json({ ok: true }, 200, { 'set-cookie': `${COOKIE_SESSION}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
