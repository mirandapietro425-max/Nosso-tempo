import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'nosso_tempo_session';
const ALLOWED_USERS = new Set(['pietro', 'emilly']);

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método não permitido.' });
  const secret = process.env.SESSION_SECRET;
  const token = (req.headers.cookie || '').split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (!token || !secret || secret.length < 32) return res.status(401).json({ authenticated: false });

  const parts = token.split('.');
  if (parts.length !== 2) return res.status(401).json({ authenticated: false });
  const [payload, signature] = parts;
  if (!payload || !signature) return res.status(401).json({ authenticated: false });
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const actualBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) {
    return res.status(401).json({ authenticated: false });
  }
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!ALLOWED_USERS.has(data.sub) || !Number.isFinite(data.exp) || data.exp <= Date.now()) {
      return res.status(401).json({ authenticated: false });
    }
    return res.status(200).json({ authenticated: true, user: { id: data.sub, name: String(data.name || data.sub) } });
  } catch {
    return res.status(401).json({ authenticated: false });
  }
}
