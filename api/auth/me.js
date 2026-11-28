import { getSessionFromRequest, setNoStore } from '../_lib/session.js';

export default function handler(req, res) {
  setNoStore(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método não permitido.' });
  const session = getSessionFromRequest(req);
  if (!session) return res.status(401).json({ authenticated: false });
  return res.status(200).json({ authenticated: true, user: { id: session.sub, name: session.name || session.sub } });
}
