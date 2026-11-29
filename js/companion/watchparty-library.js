const DEFAULT_KEY = 'nosso-tempo:cinema-library:v1';
const MAX_ENTRIES = 24;
const MAX_TITLE = 120;
const MAX_FILE_NAME = 160;
const STATUSES = new Set(['prepared', 'sent', 'received', 'saved', 'viewed', 'error']);
const MODES = new Set(['remote', 'local-only']);

function storageOr(fallback) {
  return fallback && typeof fallback.getItem === 'function' && typeof fallback.setItem === 'function'
    ? fallback
    : null;
}

function cleanText(value, max) {
  return String(value ?? '').trim().slice(0, max);
}

function normalizeEntry(entry, now = Date.now()) {
  if (!entry || typeof entry !== 'object') return null;
  const status = STATUSES.has(entry.status) ? entry.status : 'error';
  const mode = MODES.has(entry.mode) ? entry.mode : 'local-only';
  const createdAt = Number.isFinite(entry.createdAt) ? entry.createdAt : now;
  return {
    id: cleanText(entry.id, 80) || `video-${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    title: cleanText(entry.title, MAX_TITLE) || 'Vídeo sem título',
    source: cleanText(entry.source, 24) || (mode === 'remote' ? 'youtube' : 'local'),
    mode,
    status,
    url: mode === 'remote' ? cleanText(entry.url, 500) : '',
    fileName: mode === 'local-only' ? cleanText(entry.fileName, MAX_FILE_NAME) : '',
    note: cleanText(entry.note, 180),
    createdAt,
    updatedAt: Number.isFinite(entry.updatedAt) ? entry.updatedAt : createdAt,
  };
}

function readEntries(storage, key, now) {
  if (!storage) return [];
  try {
    const parsed = JSON.parse(storage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed.map(item => normalizeEntry(item, now)).filter(Boolean).slice(0, MAX_ENTRIES) : [];
  } catch {
    return [];
  }
}

function writeEntries(storage, key, entries) {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
    return true;
  } catch {
    return false;
  }
}

export function createWatchPartyLibrary({ storage = globalThis.localStorage, key = DEFAULT_KEY, now = () => Date.now() } = {}) {
  const store = storageOr(storage);
  const timestamp = () => Number.isFinite(now()) ? now() : Date.now();

  function list() {
    return readEntries(store, key, timestamp()).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  function save(entry) {
    const item = normalizeEntry(entry, timestamp());
    if (!item) return null;
    const entries = list().filter(existing => existing.id !== item.id);
    const saved = { ...item, updatedAt: timestamp() };
    writeEntries(store, key, [saved, ...entries]);
    return saved;
  }

  function update(id, patch) {
    const current = list().find(entry => entry.id === id);
    return current ? save({ ...current, ...patch, id: current.id }) : null;
  }

  function remove(id) {
    const entries = list();
    const next = entries.filter(entry => entry.id !== id);
    if (next.length === entries.length) return false;
    writeEntries(store, key, next);
    return true;
  }

  function clear() {
    if (!store) return false;
    try { store.removeItem(key); return true; } catch { return false; }
  }

  return Object.freeze({ list, save, update, remove, clear, key, maxEntries: MAX_ENTRIES });
}

export const WATCHPARTY_LIBRARY_STATUSES = Object.freeze([...STATUSES]);
export const WATCHPARTY_LIBRARY_MAX_ENTRIES = MAX_ENTRIES;
