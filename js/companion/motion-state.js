const freezeRecord = (record) => Object.freeze(record);

export const MOTION_STATES = freezeRecord({
  message: Object.freeze(['entering', 'visible', 'failed']),
  soso: Object.freeze(['idle', 'thinking', 'responding', 'error']),
  avatar: Object.freeze(['idle', 'present', 'reacting', 'caring', 'watching', 'away']),
  video: Object.freeze(['prepared', 'sending', 'sent', 'received', 'playing', 'error', 'local-only']),
  cinema: Object.freeze(['disconnected', 'connecting', 'connected', 'reconnecting', 'error']),
});

export const MOTION_LABELS = freezeRecord({
  message: freezeRecord({ entering: 'Nova mensagem', visible: 'Mensagem', failed: 'Falha ao enviar mensagem' }),
  soso: freezeRecord({ idle: 'Disponível', thinking: 'Pensando', responding: 'Respondendo', error: 'Não foi possível responder' }),
  avatar: freezeRecord({ idle: 'Em repouso', present: 'Presente', reacting: 'Reagindo', caring: 'Interagindo', watching: 'Assistindo', away: 'Ausente' }),
  video: freezeRecord({ prepared: 'Vídeo preparado', sending: 'Enviando vídeo', sent: 'Vídeo enviado', received: 'Vídeo recebido', playing: 'Vídeo reproduzindo', error: 'Erro no vídeo', 'local-only': 'Disponível somente neste dispositivo' }),
  cinema: freezeRecord({ disconnected: 'Cinema desconectado', connecting: 'Conectando ao Cinema', connected: 'Cinema conectado', reconnecting: 'Reconectando ao Cinema', error: 'Erro na conexão do Cinema' }),
});

export function isValidMotionState(component, state) {
  const states = MOTION_STATES[component];
  return Boolean(states && typeof state === 'string' && states.includes(state));
}

export function announceVisualState(liveRegion, message) {
  if (!liveRegion || typeof liveRegion.textContent !== 'string' || typeof message !== 'string') return false;
  liveRegion.textContent = message;
  return true;
}

export function setVisualState(element, state, { announcement, liveRegion } = {}) {
  if (!element?.dataset || typeof element.dataset.component !== 'string') return false;
  const component = element.dataset.component;
  if (!isValidMotionState(component, state)) return false;

  element.dataset.state = state;
  const labelElement = element.querySelector?.('[data-state-label]');
  if (labelElement) labelElement.textContent = MOTION_LABELS[component][state];

  if (typeof announcement === 'string' && liveRegion) announceVisualState(liveRegion, announcement);
  return true;
}

export function createMotionController({ liveRegion = null } = {}) {
  return Object.freeze({
    set(element, state, options = {}) {
      return setVisualState(element, state, {
        ...options,
        liveRegion: options.liveRegion ?? liveRegion,
      });
    },
    announce(message) {
      return announceVisualState(liveRegion, message);
    },
    isValid(component, state) {
      return isValidMotionState(component, state);
    },
  });
}
