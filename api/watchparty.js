import { createHmac, timingSafeEqual } from 'node:crypto';
import webpush from 'web-push';

const API = 'https://api.github.com';
const PATH = 'data/watchparty/state.json';
const MAX_BYTES = 480 * 1024;

function session(req) {
  const raw = (req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith('nosso_tempo_session='))?.slice('nosso_tempo_session='.length);
  const secret = process.env.SESSION_SECRET;
  if (!raw || !secret) return null;
  const [payload, signature] = raw.split('.');
  if (!payload || !signature) return null;
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(signature), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const user = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return user.exp > Date.now() && ['pietro', 'emilly'].includes(user.sub) ? user : null;
  } catch { return null; }
}
function config() {
  const repo = process.env.GITHUB_DATA_REPO || '', token = process.env.GITHUB_DATA_TOKEN || '';
  const branch = process.env.GITHUB_DATA_BRANCH || 'main';
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !token) throw new Error('Armazenamento privado do Cinema não configurado.');
  return { repo, token, branch };
}
async function readState() {
  const c = config();
  const response = await fetch(`${API}/repos/${c.repo}/contents/${PATH}?ref=${encodeURIComponent(c.branch)}`, {
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${c.token}`, 'X-GitHub-Api-Version': '2022-11-28' }
  });
  if (response.status === 404) return { state: { docs: {}, subscriptions: {} }, sha: null };
  const file = await response.json();
  if (!response.ok) throw new Error(file.message || 'Falha ao ler sala privada.');
  const state = JSON.parse(Buffer.from(file.content.replace(/\n/g, ''), 'base64').toString('utf8'));
  return { state: { docs: state.docs || {}, subscriptions: state.subscriptions || {} }, sha: file.sha };
}
function mergeValue(current, incoming) {
  if (incoming && typeof incoming === 'object' && !Array.isArray(incoming) && Array.isArray(incoming.__watchpartyArrayUnion)) {
    const values = Array.isArray(current) ? current.slice() : [];
    for (const item of incoming.__watchpartyArrayUnion) if (!values.some(v => v?.id && v.id === item?.id)) values.push(item);
    return values.slice(-80);
  }
  if (incoming && typeof incoming === 'object' && !Array.isArray(incoming)) {
    const result = current && typeof current === 'object' && !Array.isArray(current) ? { ...current } : {};
    for (const [key, value] of Object.entries(incoming)) result[key] = mergeValue(result[key], value);
    return result;
  }
  return incoming;
}
async function saveState(mutator) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { state, sha } = await readState();
    mutator(state);
    const serialized = JSON.stringify(state);
    if (Buffer.byteLength(serialized, 'utf8') > MAX_BYTES) throw new Error('A sala atingiu o limite de armazenamento. Remova algumas fotos ou mensagens antigas.');
    const c = config();
    const body = { message: 'Atualiza sala privada do Cinema em Dupla', content: Buffer.from(serialized).toString('base64'), branch: c.branch, ...(sha ? { sha } : {}) };
    const response = await fetch(`${API}/repos/${c.repo}/contents/${PATH}`, {
      method: 'PUT',
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${c.token}`, 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (response.ok) return state;
    if (![409, 422].includes(response.status)) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Falha ao salvar sala privada.');
    }
  }
  throw new Error('A sala foi atualizada ao mesmo tempo. Tente novamente.');
}
function sendInvitePush(subscriptions, from, content) {
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) return;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@nosso-tempo.invalid', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  const target = from === 'pietro' ? 'emilly' : 'pietro';
  const list = subscriptions[target] || [];
  const payload = JSON.stringify({
    title: `${from === 'pietro' ? 'Pietro' : 'Emilly'} te chamou para assistir 🎬`,
    body: content ? `Vamos assistir: ${String(content).slice(0, 100)}` : 'Tem um convite esperando no Nosso-tempo.',
    url: '/?watchparty=1',
    tag: 'nosso-tempo-watchparty'
  });
  return Promise.allSettled(list.map(async item => {
    try { await webpush.sendNotification(item, payload); }
    catch (error) {
      if (error.statusCode === 404 || error.statusCode === 410) {
        subscriptions[target] = (subscriptions[target] || []).filter(saved => saved.endpoint !== item.endpoint);
      }
    }
  }));
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  const user = session(req);
  if (!user) return res.status(401).json({ error: 'Sessão inválida.' });
  if (req.method === 'GET' && req.query?.action === 'push-key') {
    return res.status(200).json({ publicKey: process.env.VAPID_PUBLIC_KEY || null });
  }
  if (req.method === 'GET') {
    const id = String(req.query?.id || '');
    if (!['session', 'invite', 'all'].includes(id)) return res.status(400).json({ error: 'Documento inválido.' });
    try {
      const { state } = await readState();
      return res.status(200).json({ data: id === 'all' ? state.docs : (state.docs[id] || null) });
    } catch (error) { return res.status(503).json({ error: error.message }); }
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });
  if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return res.status(403).json({ error: 'Origem inválida.' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    if (body.action === 'subscribe') {
      const sub = body.subscription;
      if (!sub?.endpoint?.startsWith('https://') || !sub.keys?.p256dh || !sub.keys?.auth) return res.status(400).json({ error: 'Assinatura push inválida.' });
      await saveState(state => {
        const list = state.subscriptions[user.sub] || [];
        state.subscriptions[user.sub] = [...list.filter(item => item.endpoint !== sub.endpoint), sub].slice(-4);
      });
      return res.status(200).json({ subscribed: true });
    }
    if (!['write', 'delete'].includes(body.action) || !['session', 'invite'].includes(body.id)) return res.status(400).json({ error: 'Ação inválida.' });
    let pushData = null;
    const state = await saveState(current => {
      current.docs ||= {};
      if (body.action === 'delete') { delete current.docs[body.id]; return; }
      const old = current.docs[body.id] || {};
      current.docs[body.id] = body.merge ? mergeValue(old, body.data || {}) : body.data;
      if (body.id === 'invite' && body.data?.status === 'pending' && body.data?.from === user.sub && body.data?.to === (user.sub === 'pietro' ? 'emilly' : 'pietro')) {
        pushData = { from: user.sub, content: body.data.content };
      }
    });
    if (pushData) await sendInvitePush(state.subscriptions || {}, pushData.from, pushData.content);
    return res.status(200).json({ saved: true });
  } catch (error) { return res.status(503).json({ error: error.message || 'Cinema temporariamente indisponível.' }); }
}
