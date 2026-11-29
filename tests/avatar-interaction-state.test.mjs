import assert from 'node:assert/strict';
import {
  AVATAR_INTERACTION_LABELS,
  AVATAR_INTERACTION_STATES,
  applyAvatarInteractionToElement,
  createAvatarInteractionController,
  normalizeAvatarInteractionState,
  transitionAvatarInteraction,
} from '../js/companion/avatar-interaction-state.js';

const forbidden = ['fetch', 'WebSocket', 'getUserMedia', 'localStorage', 'sessionStorage', 'cookie'];
const source = await import('node:fs/promises').then(fs => fs.readFile(new URL('../js/companion/avatar-interaction-state.js', import.meta.url), 'utf8'));
const css = await import('node:fs/promises').then(fs => fs.readFile(new URL('../css/animations.css', import.meta.url), 'utf8'));

assert.deepEqual(AVATAR_INTERACTION_STATES, ['tranquila', 'feliz', 'curiosa', 'pensando', 'sonolenta', 'ouvindo']);
assert.equal(normalizeAvatarInteractionState('nao-existe'), 'tranquila');
assert.equal(normalizeAvatarInteractionState(null), 'tranquila');

assert.equal(transitionAvatarInteraction('tranquila', 'interact'), 'feliz');
assert.equal(transitionAvatarInteraction('feliz', 'focus'), 'curiosa');
assert.equal(transitionAvatarInteraction('curiosa', 'blur'), 'tranquila');
assert.equal(transitionAvatarInteraction('tranquila', 'think'), 'pensando');
assert.equal(transitionAvatarInteraction('tranquila', 'listen'), 'ouvindo');
assert.equal(transitionAvatarInteraction('sonolenta', 'timeout'), 'sonolenta');
assert.equal(transitionAvatarInteraction('sonolenta', 'think'), 'sonolenta');
assert.equal(transitionAvatarInteraction('sonolenta', 'listen'), 'sonolenta');
assert.equal(transitionAvatarInteraction('sonolenta', 'interact'), 'feliz');
assert.equal(transitionAvatarInteraction('sonolenta', 'escape'), 'tranquila');
assert.equal(transitionAvatarInteraction('pensando', 'timeout'), 'tranquila');
assert.equal(transitionAvatarInteraction('ouvindo', 'timeout'), 'tranquila');
assert.equal(transitionAvatarInteraction('tranquila', 'evento-invalido'), 'tranquila');

const timers = [];
const cleared = [];
const changes = [];
const controller = createAvatarInteractionController({
  setTimeoutFn: (callback, delay) => {
    const handle = { callback, delay };
    timers.push(handle);
    return handle;
  },
  clearTimeoutFn: handle => cleared.push(handle),
  durationMs: 1200,
  onChange: change => changes.push(change),
});
assert.equal(controller.getState(), 'tranquila');
assert.equal(controller.send('interact'), 'feliz');
assert.equal(timers[0].delay, 1200);
timers[0].callback();
assert.equal(controller.getState(), 'tranquila');
assert.deepEqual(changes.map(change => change.state), ['feliz', 'tranquila']);
controller.send('focus');
assert.equal(controller.getState(), 'curiosa');
controller.send('escape');
assert.equal(controller.getState(), 'tranquila');
assert.ok(cleared.length >= 1);
controller.dispose();

const element = {
  dataset: {},
  attributes: new Map([['aria-expanded', 'false']]),
  getAttribute(name) { return this.attributes.get(name) || null; },
  setAttribute(name, value) { this.attributes.set(name, value); },
};
const liveRegion = { textContent: '' };
assert.equal(applyAvatarInteractionToElement(element, 'feliz', { liveRegion }), true);
assert.equal(element.dataset.avatarState, 'feliz');
assert.match(element.getAttribute('aria-label'), /feliz/i);
assert.equal(liveRegion.textContent, AVATAR_INTERACTION_LABELS.feliz);
element.attributes.set('aria-expanded', 'true');
assert.equal(applyAvatarInteractionToElement(element, 'curiosa', { liveRegion }), true);
assert.match(element.getAttribute('aria-label'), /Fechar Soso/);
assert.equal(applyAvatarInteractionToElement(element, 'feliz', { liveRegion }), true);
assert.equal(liveRegion.textContent, AVATAR_INTERACTION_LABELS.feliz);
assert.equal(applyAvatarInteractionToElement(element, 'invalido', { liveRegion }), false);

for (const token of forbidden) assert.doesNotMatch(source, new RegExp(token), `não deve usar ${token}`);
for (const state of AVATAR_INTERACTION_STATES) assert.match(css, new RegExp(`data-avatar-state=\\"${state}\\"`));
assert.match(css, /prefers-reduced-motion:\s*reduce/);
