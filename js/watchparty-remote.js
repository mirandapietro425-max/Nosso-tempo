/* Adaptador remoto do Cinema em Dupla. A sincronização usa o endpoint autenticado,
   nunca grava convites no IndexedDB/localStorage compartilhado do aparelho. */
const ENDPOINT = '/api/watchparty';
const POLL_MS = 2500;

export function doc(_db, collection, id) {
  if (collection !== 'watchparty' || !['session', 'invite'].includes(id)) throw new TypeError('Documento de watch party inválido.');
  return Object.freeze({ collection, id });
}
export function arrayUnion(...items) { return { __watchpartyArrayUnion: items }; }
async function request(url, options = {}) {
  const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store', ...options,
    headers: { ...(options.headers || {}), ...(options.body ? { 'Content-Type': 'application/json' } : {}) } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Cinema indisponível (${response.status}).`);
  return payload;
}
function snapshot(reference, value) {
  return Object.freeze({ id: reference.id, ref: reference, exists: () => value !== null, data: () => value == null ? undefined : structuredClone(value) });
}
export async function getDoc(reference) {
  const result = await request(`${ENDPOINT}?id=${encodeURIComponent(reference.id)}`);
  return snapshot(reference, result.data ?? null);
}
export async function setDoc(reference, data, options = {}) {
  await request(ENDPOINT, { method: 'POST', body: JSON.stringify({ action: 'write', id: reference.id, data, merge: Boolean(options.merge) }) });
}
export async function updateDoc(reference, data) {
  await setDoc(reference, data, { merge: true });
}
export async function deleteDoc(reference) {
  await request(ENDPOINT, { method: 'POST', body: JSON.stringify({ action: 'delete', id: reference.id }) });
}
export function onSnapshot(reference, next, error) {
  let active = true, busy = false, lastVersion = '';
  const poll = async () => {
    if (!active || busy) return;
    busy = true;
    try {
      const snap = await getDoc(reference);
      const value = snap.exists() ? JSON.stringify(snap.data()) : 'null';
      if (value !== lastVersion) { lastVersion = value; if (active) next(snap); }
    } catch (err) { if (active) error?.(err); }
    finally { busy = false; }
  };
  void poll();
  const timer = window.setInterval(poll, POLL_MS);
  return () => { active = false; window.clearInterval(timer); };
}
export async function enableWatchPartyNotifications() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    throw new Error('Este navegador não oferece notificações push. O convite aparecerá quando o site estiver aberto.');
  }
  let permission = Notification.permission;
  if (permission !== 'granted') permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Permissão de notificação não concedida.');
  const { publicKey } = await request(`${ENDPOINT}?action=push-key`);
  if (!publicKey) throw new Error('Notificações ainda não foram configuradas no servidor.');
  const registration = await navigator.serviceWorker.ready;
  const existing = await registration.pushManager.getSubscription();
  const subscription = existing || await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: Uint8Array.from(atob(publicKey.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
  });
  await request(ENDPOINT, { method: 'POST', body: JSON.stringify({ action: 'subscribe', subscription: subscription.toJSON() }) });
  return true;
}
