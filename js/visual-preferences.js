import { getEffectiveMotionMode, normalizeVisualPreferences } from './motion-preferences.js';

const STORAGE_KEY = 'nosso-tempo.visual-preferences.v1';
let petalInterval = 0;
let petalTimeouts = new Set();
let petalNodes = new Set();
let preferencesInitialized = false;

function readPreferences() {
  try { return normalizeVisualPreferences(JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')); }
  catch (_) { return normalizeVisualPreferences(null); }
}

function savePreferences(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
}

function clearPetals() {
  window.clearInterval(petalInterval);
  petalInterval = 0;
  for (const timer of petalTimeouts) window.clearTimeout(timer);
  petalTimeouts.clear();
  for (const node of petalNodes) node.remove();
  petalNodes.clear();
}

function spawnPetal(mode) {
  if (document.hidden || mode === 'off') return;
  const petal = document.createElement('span');
  petal.className = 'site-petal';
  petal.setAttribute('aria-hidden', 'true');
  petal.textContent = Math.random() < 0.55 ? '🌸' : '🌷';
  petal.style.left = `${Math.random() * 100}vw`;
  petal.style.setProperty('--drift', `${Math.round((Math.random() - 0.5) * 120)}px`);
  petal.style.setProperty('--petal-duration', mode === 'soft' ? '15s' : '9s');
  document.body.appendChild(petal);
  petalNodes.add(petal);
  const timer = window.setTimeout(() => {
    petal.remove();
    petalNodes.delete(petal);
    petalTimeouts.delete(timer);
  }, mode === 'soft' ? 16000 : 10000);
  petalTimeouts.add(timer);
}

function syncPetals(enabled, mode) {
  clearPetals();
  if (!enabled || mode === 'off' || document.hidden) return;
  spawnPetal(mode);
  petalInterval = window.setInterval(() => spawnPetal(mode), mode === 'soft' ? 6000 : 2800);
}

export function initVisualPreferences() {
  const select = document.getElementById('animation-mode');
  const toggle = document.getElementById('petals-enabled');
  if (!select || !toggle) return;
  if (preferencesInitialized) return;
  preferencesInitialized = true;

  const state = readPreferences();
  select.value = state.mode;
  toggle.checked = state.petals;
  const help = document.getElementById('motion-help');
  const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');

  function apply() {
    state.mode = select.value;
    state.petals = toggle.checked;
    const effectiveMode = getEffectiveMotionMode(state.mode, !!motionQuery?.matches);
    document.body.dataset.motion = effectiveMode;
    document.documentElement.dataset.motion = effectiveMode;
    const petalsMode = state.petals ? 'on' : 'off';
    document.documentElement.dataset.petals = petalsMode;
    if (document.body) document.body.dataset.petals = petalsMode;
    if (motionQuery?.matches && help) {
      help.textContent = 'O aparelho pediu movimento reduzido; os efeitos móveis ficam desligados por segurança.';
    } else if (help) {
      help.textContent = 'Normal, Suave e Desligado afetam efeitos visuais. Pétalas podem ser ligadas à parte. Preferência só neste aparelho.';
    }
    window.dispatchEvent(new CustomEvent('nt:motion-mode-change', { detail: { mode: effectiveMode } }));
    syncPetals(state.petals, effectiveMode);
    savePreferences(state);
  }

  select.addEventListener('change', apply);
  toggle.addEventListener('change', apply);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearPetals();
    else syncPetals(state.petals, getEffectiveMotionMode(state.mode, !!motionQuery?.matches));
  });
  if (motionQuery?.addEventListener) motionQuery.addEventListener('change', apply);
  else motionQuery?.addListener?.(apply);
  apply();
}
