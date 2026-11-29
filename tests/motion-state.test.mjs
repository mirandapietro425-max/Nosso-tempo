import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMotionController,
  isValidMotionState,
  MOTION_LABELS,
  MOTION_STATES,
  setVisualState,
} from '../js/companion/motion-state.js';

function fakeElement(component) {
  const label = { textContent: '' };
  return {
    dataset: { component, state: 'idle' },
    label,
    querySelector(selector) { return selector === '[data-state-label]' ? label : null; },
  };
}

const liveRegion = () => ({ textContent: '' });

test('estados e rótulos são imutáveis e cobrem os componentes previstos', () => {
  assert.deepEqual(Object.keys(MOTION_STATES).sort(), ['avatar', 'cinema', 'message', 'soso', 'video']);
  assert.equal(Object.isFrozen(MOTION_STATES), true);
  assert.equal(Object.isFrozen(MOTION_STATES.video), true);
  assert.equal(Object.isFrozen(MOTION_LABELS), true);
  for (const [component, states] of Object.entries(MOTION_STATES)) {
    for (const state of states) assert.equal(isValidMotionState(component, state), true);
  }
});

test('rejeita estado desconhecido ou componente incorreto sem alterar o estado anterior', () => {
  const element = fakeElement('video');
  element.dataset.state = 'received';
  assert.equal(setVisualState(element, 'synchronized'), false);
  assert.equal(setVisualState(element, 'thinking'), false);
  assert.equal(setVisualState({}, 'idle'), false);
  assert.equal(setVisualState(null, 'idle'), false);
  assert.equal(element.dataset.state, 'received');
});

test('define data-state e rótulo acessível sem inserir HTML', () => {
  const element = fakeElement('video');
  assert.equal(setVisualState(element, 'local-only'), true);
  assert.equal(element.dataset.state, 'local-only');
  assert.equal(element.label.textContent, 'Disponível somente neste dispositivo');
});

test('alterações não anunciam automaticamente e anúncio opt-in usa texto puro', () => {
  const element = fakeElement('video');
  const region = liveRegion();
  setVisualState(element, 'received', { liveRegion: region });
  assert.equal(region.textContent, '');
  setVisualState(element, 'received', { announcement: 'Você recebeu um vídeo.', liveRegion: region });
  assert.equal(region.textContent, 'Você recebeu um vídeo.');
  assert.equal(setVisualState(element, 'error', { announcement: 'Erro', liveRegion: null }), true);
});

test('controller aceita região padrão ou específica para cada anúncio', () => {
  const element = fakeElement('soso');
  const defaultRegion = liveRegion();
  const specificRegion = liveRegion();
  const motion = createMotionController({ liveRegion: defaultRegion });
  assert.equal(motion.set(element, 'thinking'), true);
  assert.equal(motion.set(element, 'responding', { announcement: 'Soso está respondendo.' }), true);
  assert.equal(defaultRegion.textContent, 'Soso está respondendo.');
  motion.set(element, 'idle', { announcement: 'Concluído.', liveRegion: specificRegion });
  assert.equal(specificRegion.textContent, 'Concluído.');
  assert.equal(motion.isValid('soso', 'idle'), true);
  assert.equal(motion.isValid('soso', 'sent'), false);
});

test('modo local permanece diferente de enviado ou recebido', () => {
  const element = fakeElement('video');
  assert.equal(setVisualState(element, 'local-only'), true);
  assert.notEqual(element.dataset.state, 'sent');
  assert.notEqual(element.dataset.state, 'received');
});
