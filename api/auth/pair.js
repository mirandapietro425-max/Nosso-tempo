import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const COOKIE = 'nosso_tempo_session';
const SESSION_TTL_SECONDS = 180 * 24 * 60 * 60;
const ALLOWED_USERS = new Set(['pietro', 'emilly']);
const PAIR_ATTEMPT_WINDOW_MS = 5 * 60 * 1000;
const MAX_PAIR_ATTEMPTS = 5;
const pairAttemptWindows = new Map();

function allowPairAttempt(req, now = Date.now()) {
  const ip = String(req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
    .split(',')[0].trim().slice(0, 100) || 'unknown';
  let bucket = pairAttemptWindows.get(ip);
  if (!bucket || now - bucket.startedAt >= PAIR_ATTEMPT_WINDOW_MS) {
    if (pairAttemptWindows.size >= 1000) {
      for (const [key, entry] of pairAttemptWindows) {
        if (now - entry.startedAt >= PAIR_ATTEMPT_WINDOW_MS) pairAttemptWindows.delete(key);
      }
      if (pairAttemptWindows.size >= 1000) pairAttemptWindows.delete(pairAttemptWindows.keys().next().value);
    }
    pairAttemptWindows.set(ip, { startedAt: now, count: 1 });
    return { allowed: true };
  }
  if (bucket.count >= MAX_PAIR_ATTEMPTS) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((bucket.startedAt + PAIR_ATTEMPT_WINDOW_MS - now) / 1000)) };
  }
  bucket.count += 1;
  return { allowed: true };
}

function equal(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

function verifyCode(code, stored) {
  const [scheme, salt, hash] = String(stored || '').split('$');
  if (scheme !== 'scrypt' || !/^[a-f0-9]{32}$/i.test(salt || '') || !/^[a-f0-9]{128}$/i.test(hash || '')) return false;
  const actual = scryptSync(code, salt, 64).toString('hex');
  return equal(actual, hash);
}

function rejectOrigin(req) {
  const origin = req.headers?.origin;
  if (!origin) return false;
  try {
    return !req.headers?.host || new URL(origin).host !== req.headers.host;
  } catch {
    return true;
  }
}

function readBody(req) {
  const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {});
  if (Buffer.byteLength(raw) > 4096) return { error: 'Requisição muito grande.', status: 413 };
  if (typeof req.body === 'string') {
    try { return { body: JSON.parse(req.body) }; }
    catch { return { error: 'Dados inválidos.', status: 400 }; }
  }
  return { body: req.body ?? {} };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });
  if (rejectOrigin(req)) return res.status(403).json({ error: 'Origem inválida.' });
  const attempt = allowPairAttempt(req);
  if (!attempt.allowed) {
    res.setHeader('Retry-After', String(attempt.retryAfter));
    return res.status(429).json({ error: 'Muitas tentativas de pareamento. Aguarde antes de tentar novamente.' });
  }

  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) return res.status(503).json({ error: 'A proteção ainda não está configurada.' });

  const parsed = readBody(req);
  if (parsed.error) return res.status(parsed.status).json({ error: parsed.error });
  const code = String(parsed.body?.code || '').trim();
  if (!code || code.length > 256) return res.status(400).json({ error: 'Informe o código de pareamento.' });

  const configured = [];
  for (const key of ['DEVICE_PAIRING_CODES_JSON', 'DEVICE_PAIRING_CODES_EXTRA_JSON', 'DEVICE_PAIRING_CODES_DESKTOP_JSON']) {
    const raw = process.env[key];
    if (!raw) continue;
    let entries;
    try { entries = JSON.parse(raw); }
    catch { return res.status(503).json({ error: 'O pareamento ainda não está configurado.' }); }
    if (!Array.isArray(entries)) return res.status(503).json({ error: 'O pareamento ainda não está configurado.' });
    configured.push(...entries);
  }
  const now = Date.now();
  const active = configured.filter((item) => item && item.enabled !== false && ALLOWED_USERS.has(item.username) && Number(item.expiresAt) > now);
  if (!active.length) return res.status(503).json({ error: 'Os códigos expiraram ou o pareamento precisa ser configurado novamente.' });

  const user = active.find((item) => verifyCode(code, item.codeHash));
  if (!user) return res.status(401).json({ error: 'Código inválido ou expirado.' });

  const name = String(user.displayName || user.username).slice(0, 80);
  const payload = Buffer.from(JSON.stringify({
    sub: user.username,
    name,
    iat: now,
    exp: now + SESSION_TTL_SECONDS * 1000,
    nonce: randomBytes(16).toString('hex'),
  })).toString('base64url');
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  res.setHeader('Set-Cookie', `${COOKIE}=${payload}.${signature}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}`);
  return res.status(200).json({ ok: true, user: { id: user.username, name } });
}
