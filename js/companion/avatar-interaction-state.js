export const AVATAR_INTERACTION_STATES = Object.freeze([
  'tranquila',
  'feliz',
  'curiosa',
  'pensando',
  'sonolenta',
  'ouvindo',
]);

const VALID_STATES = new Set(AVATAR_INTERACTION_STATES);

export const AVATAR_INTERACTION_LABELS = Object.freeze({
  tranquila: 'Soso está tranquila.',
  feliz: 'Soso está feliz.',
  curiosa: 'Soso está curiosa.',
  pensando: 'Soso está pensando.',
  sonolenta: 'Soso está sonolenta.',
  ouvindo: 'Soso está ouvindo visualmente.',
});

const TEMPORARY_STATES = new Set(['feliz', 'curiosa', 'pensando', 'ouvindo']);

export function isValidAvatarInteractionState(state) {
  return typeof state === 'string' && VALID_STATES.has(state);
}

export function normalizeAvatarInteractionState(state) {
  return isValidAvatarInteractionState(state) ? state : 'tranquila';
}

export function transitionAvatarInteraction(currentState, event) {
  const current = normalizeAvatarInteractionState(currentState);
  switch (event) {
    case 'interact':
      return 'feliz';
    case 'sleep':
      return 'sonolenta';
    case 'focus':
      return current === 'sonolenta' ? current : 'curiosa';
    case 'think':
      return current === 'sonolenta' ? current : 'pensando';
    case 'listen':
      return current === 'sonolenta' ? current : 'ouvindo';
    case 'blur':
      return current === 'curiosa' ? 'tranquila' : current;
    case 'timeout':
      return TEMPORARY_STATES.has(current) ? 'tranquila' : current;
    case 'escape':
      return 'tranquila';
    default:
      return current;
  }
}

export function createAvatarInteractionController({
  initialState = 'tranquila',
  setTimeoutFn = globalThis.setTimeout,
  clearTimeoutFn = globalThis.clearTimeout,
  durationMs = 1800,
  onChange = () => {},
} = {}) {
  if (typeof setTimeoutFn !== 'function' || typeof clearTimeoutFn !== 'function') {
    throw new TypeError('O controlador precisa de timers compatíveis.');
  }
  if (typeof onChange !== 'function') throw new TypeError('onChange precisa ser uma função.');

  let state = normalizeAvatarInteractionState(initialState);
  let timer = null;

  const notify = (next, event) => {
    if (next === state) return false;
    state = next;
    onChange({ state, label: AVATAR_INTERACTION_LABELS[state], event });
    return true;
  };

  const schedule = () => {
    if (timer !== null) clearTimeoutFn(timer);
    timer = null;
    if (!TEMPORARY_STATES.has(state) || durationMs <= 0) return;
    timer = setTimeoutFn(() => {
      timer = null;
      notify(transitionAvatarInteraction(state, 'timeout'), 'timeout');
    }, durationMs);
  };

  const send = event => {
    const next = transitionAvatarInteraction(state, event);
    const changed = notify(next, event);
    if (changed) schedule();
    return state;
  };

  return Object.freeze({
    getState: () => state,
    send,
    dispose: () => {
      if (timer !== null) clearTimeoutFn(timer);
      timer = null;
    },
  });
}

export function applyAvatarInteractionToElement(element, state, {
  liveRegion = null,
  prefix = 'Soso',
} = {}) {
  if (!element?.dataset || !isValidAvatarInteractionState(state)) return false;
  const previous = element.dataset.avatarState;
  element.dataset.avatarState = state;
  element.setAttribute('aria-label', `${AVATAR_INTERACTION_LABELS[state]} ${element.getAttribute('aria-expanded') === 'true' ? 'Fechar' : 'Abrir'} ${prefix}.`);
  if (liveRegion && previous !== state && typeof liveRegion.textContent === 'string') {
    liveRegion.textContent = AVATAR_INTERACTION_LABELS[state];
  }
  return previous !== state;
}
