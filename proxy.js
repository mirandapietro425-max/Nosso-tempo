import { createHmac, timingSafeEqual } from 'node:crypto';
import { next } from '@vercel/functions';

const COOKIE = 'nosso_tempo_session';
const ALLOWED_USERS = new Set(['pietro', 'emilly']);

function validSession(token, secret) {
  if (!token || !secret || secret.length < 32) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const actualBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return ALLOWED_USERS.has(data.sub) && Number.isFinite(data.exp) && data.exp > Date.now();
  } catch {
    return false;
  }
}

export default function proxy(request) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    return new Response('A proteção do site ainda não está configurada.', {
      status: 503,
      headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const cookie = request.headers.get('cookie') || '';
  const token = cookie.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (validSession(token, secret)) {
    return next({ headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  }
  return Response.redirect(new URL('/login.html', request.url), 307);
}

export const config = {
  runtime: 'nodejs',
  matcher: ['/((?!login\\.html|api/auth/(?:pair|logout|me)|favicon\\.ico|manifest\\.json).*)'],
};
