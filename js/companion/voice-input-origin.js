export function createVoiceInputOriginTracker() {
  const voiceOriginInputs = new WeakSet();

  return Object.freeze({
    mark(input) {
      if (input && typeof input === 'object') voiceOriginInputs.add(input);
    },
    isMarked(input) {
      return Boolean(input && typeof input === 'object' && voiceOriginInputs.has(input));
    },
    clear(input) {
      if (input && typeof input === 'object') voiceOriginInputs.delete(input);
    },
    clearIfEmpty(input) {
      if (input && typeof input === 'object'
        && voiceOriginInputs.has(input)
        && !String(input.value ?? '').trim()) {
        voiceOriginInputs.delete(input);
      }
    },
  });
}
