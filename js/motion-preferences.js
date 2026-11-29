export const ANIMATION_MODES = Object.freeze(['normal', 'soft', 'off']);

export function normalizeAnimationMode(value) {
  return ANIMATION_MODES.includes(value) ? value : 'normal';
}

export function getEffectiveMotionMode(value, prefersReducedMotion = false) {
  return prefersReducedMotion ? 'off' : normalizeAnimationMode(value);
}

const PETAL_EMOJI_RE = /(?:🌸|🌷|🌺|🌹|🌼|🌻|💮|🏵(?:\uFE0F)?|💐)/u;

export function isPetalEmoji(value) {
  return typeof value === 'string' && PETAL_EMOJI_RE.test(value);
}

export function filterPetalElements(elements, petalsEnabled = true) {
  const values = Array.isArray(elements) ? elements : [];
  return petalsEnabled ? values.slice() : values.filter(value => !isPetalEmoji(value));
}

export function normalizeVisualPreferences(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return {
    mode: normalizeAnimationMode(source.mode),
    petals: typeof source.petals === 'boolean' ? source.petals : true,
  };
}
