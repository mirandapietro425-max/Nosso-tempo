import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { getSessionFromRequest, setNoStore } from './_lib/session.js';

const API = 'https://api.github.com';
const MAX_MEMORY_BYTES = 512 * 1024;

function encryptionKey() {
  const secret = process.env.MEMORY_ENCRYPTION_KEY;
  if (!secret) throw new Error('MEMORY_ENCRYPTION_KEY ausente.');
  return createHash('sha256').update(secret, 'utf8').digest();
}

function encrypt(value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return { v: 1, iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') };
}

function decrypt(envelope) {
  if (!envelope || envelope.v !== 1 || !envelope.iv || !envelope.tag || !envelope.data) throw new Error('Envelope de memória inválido.');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(envelope.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(envelope.tag, 'base64'));
  return JSON.parse(Buffer.concat([decipher.update(Buffer.from(envelope.data, 'base64')), decipher.final()]).toString('utf8'));
}

function storageSettings() {
  const repo = process.env.GITHUB_DATA_REPO || '';
  const token = process.env.GITHUB_DATA_TOKEN || '';
  const branch = process.env.GITHUB_DATA_BRANCH || 'main';
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !token) throw new Error('GITHUB_DATA_REPO/TOKEN ausentes.');
  return { repo, token, branch };
}

async function getFile(path) {
  const config = storageSettings();
  const response = await fetch(`${API}/repos/${config.repo}/contents/${path}?ref=${encodeURIComponent(config.branch)}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${config.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (response.status === 404) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error('Falha ao ler snapshot privado no GitHub.');
  return data;
}

function validMemory(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

export default async function handler(req, res) {
  setNoStore(res);
  const user = getSessionFromRequest(req);
  if (!user) return res.status(401).json({ error: 'Sessão inválida.' });
  if (req.method !== 'GET' && req.method !== 'PUT') return res.status(405).json({ error: 'Método não permitido.' });

  const path = `data/pestinha-memory/${user.sub}.json`;
  try {
    if (req.method === 'GET') {
      const file = await getFile(path);
      if (!file) return res.status(200).json({ memory: {}, updated: false });
      const envelope = JSON.parse(Buffer.from(String(file.content || '').replace(/\n/g, ''), 'base64').toString('utf8'));
      const memory = decrypt(envelope);
      if (!validMemory(memory)) throw new Error('Formato de memória remota inválido.');
      return res.status(200).json({ memory, updated: true });
    }

    if (req.headers.origin) {
      try {
        if (new URL(req.headers.origin).host !== req.headers.host) return res.status(403).json({ error: 'Origem inválida.' });
      } catch {
        return res.status(403).json({ error: 'Origem inválida.' });
      }
    }

    let memory = req.body;
    if (typeof memory === 'string') {
      if (Buffer.byteLength(memory, 'utf8') > MAX_MEMORY_BYTES) return res.status(413).json({ error: 'Memória excede 512 KB.' });
      try { memory = JSON.parse(memory); } catch { return res.status(400).json({ error: 'JSON inválido.' }); }
    }
    if (!validMemory(memory)) return res.status(400).json({ error: 'Formato inválido.' });
    const serialized = JSON.stringify(memory);
    if (Buffer.byteLength(serialized, 'utf8') > MAX_MEMORY_BYTES) return res.status(413).json({ error: 'Memória excede 512 KB.' });

    // A leitura é obrigatória antes do PUT: erros de conexão/permissão não podem
    // ser tratados como arquivo ausente e nunca devem permitir sobrescrever estado.
    const previous = await getFile(path);
    const config = storageSettings();
    const payload = Buffer.from(JSON.stringify(encrypt(memory)), 'utf8').toString('base64');
    const response = await fetch(`${API}/repos/${config.repo}/contents/${path}`, {
      method: 'PUT',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${config.token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: `Atualiza memória privada (${user.sub})`,
        content: payload,
        branch: config.branch,
        ...(previous?.sha ? { sha: previous.sha } : {}),
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (response.status === 409 || response.status === 422) {
      return res.status(409).json({ error: 'Conflito de gravação. Recarregue a memória antes de tentar novamente.' });
    }
    if (!response.ok) return res.status(502).json({ error: 'GitHub recusou a gravação.' });
    return res.status(200).json({ saved: true });
  } catch {
    return res.status(503).json({ error: 'Armazenamento indisponível ou não configurado.' });
  }
}
