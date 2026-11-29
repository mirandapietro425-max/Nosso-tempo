import { next } from '@vercel/functions';
import { getSessionFromRequest } from './api/_lib/session.js';

const NO_STORE = 'private, no-store, max-age=0';
const PUBLIC_AUTH_PATHS = new Set([
  '/login.html',
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/me',
  // A new browser has no session yet; it must reach the pairing-code verifier.
  '/api/auth/pair',
]);

export default function proxy(request) {
  // A proteção fica desativada por padrão: Production não pode ser bloqueada
  // por uma publicação sem configuração/validação explícita.
  if (process.env.PRIVATE_ACCESS_ENABLED !== 'true') return next();

  const url = new URL(request.url);
  if (PUBLIC_AUTH_PATHS.has(url.pathname)) return next();

  if (getSessionFromRequest(request)) {
    return next({ headers: { 'Cache-Control': NO_STORE } });
  }

  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    return new Response(JSON.stringify({ error: 'Sessão inválida.', authenticated: false }), {
      status: 401,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': NO_STORE, Pragma: 'no-cache' },
    });
  }

  const response = Response.redirect(new URL('/login.html', request.url), 307);
  response.headers.set('Cache-Control', NO_STORE);
  response.headers.set('Pragma', 'no-cache');
  return response;
}

export const config = {
  runtime: 'nodejs',
  matcher: ['/((?!login\\.html|api/auth/(?:login|logout|me|pair)(?:/|$)|favicon\\.ico|manifest\\.json|.*\\.(?:css|js|mjs|woff2?|ttf|otf)$).*)'],
};
