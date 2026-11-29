export const CANTINHO_STORAGE_KEY = 'nt-cantinho-state-v1';
export const CANTINHO_SCHEMA_VERSION = 1;
export const LAMP_STATES = Object.freeze(['apagado', 'aceso', 'suave']);
export const MAX_NOTE_LENGTH = 140;

export function createCantinhoState(overrides = {}) {
  const lampiao = LAMP_STATES.includes(overrides.lampiao) ? overrides.lampiao : 'apagado';
  return Object.freeze({
    versao: CANTINHO_SCHEMA_VERSION,
    lampiao,
    recado: normalizeCantinhoNote(overrides.recado),
  });
}

export function normalizeCantinhoNote(value) {
  return String(value ?? '').trim().slice(0, MAX_NOTE_LENGTH);
}

export function transitionCantinho(state, action) {
  const current = createCantinhoState(state || {});
  if (action === 'alternar-lampiao') {
    const index = LAMP_STATES.indexOf(current.lampiao);
    return createCantinhoState({ ...current, lampiao: LAMP_STATES[(index + 1) % LAMP_STATES.length] });
  }
  if (action === 'apagar-recado') return createCantinhoState({ ...current, recado: '' });
  if (action && typeof action === 'object' && action.type === 'definir-recado') {
    return createCantinhoState({ ...current, recado: action.value });
  }
  return current;
}

export function serializeCantinhoState(state) {
  return JSON.stringify(createCantinhoState(state));
}

export function deserializeCantinhoState(raw) {
  try {
    const parsed = JSON.parse(String(raw));
    if (!parsed || parsed.versao !== CANTINHO_SCHEMA_VERSION) return createCantinhoState();
    return createCantinhoState(parsed);
  } catch {
    return createCantinhoState();
  }
}

export function loadCantinhoState(storage, key = CANTINHO_STORAGE_KEY) {
  try {
    return deserializeCantinhoState(storage?.getItem(key));
  } catch {
    return createCantinhoState();
  }
}

export function saveCantinhoState(storage, state, key = CANTINHO_STORAGE_KEY) {
  try {
    storage?.setItem(key, serializeCantinhoState(state));
    return true;
  } catch {
    return false;
  }
}
