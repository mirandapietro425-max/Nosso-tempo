import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { ALLOWED_USER_IDS, SESSION_COOKIE, setNoStore, signSession } from '../_lib/session.js';

function equal(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

function verify(password, stored) {
  const [kind, salt, hash] = String(stored || '').split('$');
  if (kind !== 'scrypt' || !salt || !hash) return false;
  return equal(scryptSync(password, salt, 64).toString('hex'), hash);
}

export default async function handler(req, res) {
  setNoStore(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });
  if (req.headers.origin) {
    try {
      if (new URL(req.headers.origin).host !== req.headers.host) return res.status(403).json({ error: 'Origem inválida.' });
    } catch {
      return res.status(403).json({ error: 'Origem inválida.' });
    }
  }

  let body = req.body;
  if (typeof body === 'string') {
    if (Buffer.byteLength(body) > 4096) return res.status(413).json({ error: 'Requisição muito grande.' });
    try { body = JSON.parse(body); } catch { return res.status(400).json({ error: 'Dados inválidos.' }); }
  }
  const username = String(body?.username || '').trim().toLowerCase();
  const password = String(body?.password || '');
  if (!username || !password || password.length > 256) return res.status(400).json({ error: 'Informe usuário e senha.' });

  let users = [];
  try { users = JSON.parse(process.env.SITE_USERS_JSON || '[]'); } catch {
    return res.status(503).json({ error: 'Autenticação ainda não configurada neste Preview.' });
  }
  const configuredIds = new Set(Array.isArray(users)
    ? users
      .filter(item => item && item.enabled !== false && typeof item.passwordHash === 'string' && item.passwordHash.startsWith('scrypt$'))
      .map(item => String(item.username || '').trim().toLowerCase())
      .filter(id => ALLOWED_USER_IDS.includes(id))
    : []);
  if (ALLOWED_USER_IDS.some(id => !configuredIds.has(id))) {
    return res.status(503).json({ error: 'Autenticação ainda não configurada para as duas contas neste Preview.' });
  }
  const user = Array.isArray(users) && ALLOWED_USER_IDS.includes(username)
    ? users.find(item => String(item.username || '').trim().toLowerCase() === username && item.enabled !== false)
    : null;
  if (!user || !verify(password, user.passwordHash)) return res.status(401).json({ error: 'Usuário ou senha incorretos.' });

  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) return res.status(503).json({ error: 'Autenticação ainda não configurada.' });
  const name = String(user.displayName || username).slice(0, 80);
  // Isto mantém a sessão neste navegador; não lê nem prova um ID físico do celular.
  const rememberDevice = body?.rememberDevice === true;
  const maxAge = rememberDevice ? 180 * 24 * 60 * 60 : 7 * 24 * 60 * 60;
  const token = signSession({ sub: username, name, exp: Date.now() + maxAge * 1000, nonce: randomBytes(12).toString('hex') }, secret);
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`);
  return res.status(200).json({ ok: true, user: { id: username, name } });
}
