/* Adaptador remoto do Cinema em Dupla. Um único polling compartilhado por aba
   reduz leituras no GitHub; convites nunca ficam presos ao IndexedDB local. */
const ENDPOINT = '/api/watchparty';
const POLL_MS = 3000;
const watchers = new Set();
const lastValues = new Map();
let pollTimer = null;
let pollBusy = false;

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
  return Object.freeze({
    id: reference.id,
    ref: reference,
    metadata: Object.freeze({ fromCache: false, hasPendingWrites: false }),
    exists: () => value !== null && value !== undefined,
    data: () => value == null ? undefined : structuredClone(value),
  });
}
export async function getDoc(reference) {
  const result = await request(`${ENDPOINT}?id=${encodeURIComponent(reference.id)}`);
  return snapshot(reference, result.data ?? null);
}
export async function setDoc(reference, data, options = {}) {
  await request(ENDPOINT, { method: 'POST', body: JSON.stringify({ action: 'write', id: reference.id, data, merge: Boolean(options.merge) }) });
}
export async function updateDoc(reference, data) { await setDoc(reference, data, { merge: true }); }
export async function deleteDoc(reference) {
  await request(ENDPOINT, { method: 'POST', body: JSON.stringify({ action: 'delete', id: reference.id }) });
}
async function pollAll() {
  if (pollBusy || !watchers.size) return;
  pollBusy = true;
  try {
    const result = await request(`${ENDPOINT}?id=all`);
    for (const watcher of [...watchers]) {
      const value = result.data?.[watcher.reference.id] ?? null;
      const serialized = JSON.stringify(value);
      const changed = lastValues.get(watcher.reference.id) !== serialized;
      if (changed) {
        lastValues.set(watcher.reference.id, serialized);
        try { watcher.next(snapshot(watcher.reference, value)); } catch (error) { queueMicrotask(() => { throw error; }); }
      }
      try { watcher.success?.(); } catch (error) { queueMicrotask(() => { throw error; }); }
    }
  } catch (error) {
    for (const watcher of [...watchers]) watcher.error?.(error);
  } finally { pollBusy = false; }
}
export function onSnapshot(reference, next, error, success) {
  const watcher = { reference, next, error, success };
  watchers.add(watcher);
  lastValues.delete(reference.id);
  if (!pollTimer) pollTimer = window.setInterval(pollAll, POLL_MS);
  void pollAll();
  return () => {
    watchers.delete(watcher);
    if (!watchers.size && pollTimer) { window.clearInterval(pollTimer); pollTimer = null; }
  };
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
