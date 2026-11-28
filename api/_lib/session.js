import { createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'nosso_tempo_session';
export const ALLOWED_USER_IDS = Object.freeze(['pietro', 'emilly']);

export function signSession(claims, secret) {
  if (typeof secret !== 'string' || secret.length < 32) throw new Error('SESSION_SECRET inválido.');
  const payload = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token, secret) {
  if (typeof token !== 'string' || typeof secret !== 'string' || secret.length < 32) return null;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const [payload, signature] = parts;
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const actualBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) return null;

  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!claims || typeof claims !== 'object' || Array.isArray(claims)) return null;
    if (!ALLOWED_USER_IDS.includes(claims.sub)) return null;
    if (!Number.isSafeInteger(claims.exp) || claims.exp <= Date.now()) return null;
    return claims;
  } catch {
    return null;
  }
}

export function getSessionToken(cookieHeader = '') {
  for (const part of String(cookieHeader).split(';')) {
    const item = part.trim();
    if (!item.startsWith(`${SESSION_COOKIE}=`)) continue;
    const value = item.slice(SESSION_COOKIE.length + 1);
    try { return decodeURIComponent(value); } catch { return value; }
  }
  return null;
}

export function getSessionFromRequest(req, secret = process.env.SESSION_SECRET) {
  return verifySessionToken(getSessionToken(req?.headers?.cookie || ''), secret);
}

export function setNoStore(res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('Pragma', 'no-cache');
}
