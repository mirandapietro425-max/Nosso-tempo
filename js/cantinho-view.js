import {
  createCantinhoState,
  loadCantinhoState,
  saveCantinhoState,
  transitionCantinho,
} from './cantinho-state.js';

const labels = {
  apagado: 'Lampião apagado',
  aceso: 'Lampião aceso',
  suave: 'Lampião em brilho suave',
};

function getStorage() {
  try { return window.localStorage; } catch { return null; }
}

export function initCantinho() {
  const root = document.getElementById('sec-cantinho');
  if (!root || root.dataset.initialized === 'true') return false;
  root.dataset.initialized = 'true';
  const lamp = root.querySelector('[data-cantinho-lamp]');
  const note = root.querySelector('[data-cantinho-note]');
  const count = root.querySelector('[data-cantinho-count]');
  const status = root.querySelector('[data-cantinho-status]');
  const clear = root.querySelector('[data-cantinho-clear]');
  const storage = getStorage();
  let state = loadCantinhoState(storage);

  const announce = message => { if (status) status.textContent = message; };
  const render = () => {
    root.dataset.lampState = state.lampiao;
    if (lamp) {
      lamp.setAttribute('aria-pressed', state.lampiao !== 'apagado' ? 'true' : 'false');
      lamp.setAttribute('aria-label', `${labels[state.lampiao]}. Toque para alternar.`);
      lamp.querySelector('[data-cantinho-lamp-label]')?.replaceChildren(document.createTextNode(labels[state.lampiao]));
    }
    if (note && note.value !== state.recado) note.value = state.recado;
    if (count) count.textContent = `${state.recado.length}/140 caracteres`;
  };
  const commit = (next, message) => {
    state = next;
    saveCantinhoState(storage, state);
    render();
    if (message) announce(message);
  };

  lamp?.addEventListener('click', () => {
    const next = transitionCantinho(state, 'alternar-lampiao');
    commit(next, labels[next.lampiao]);
  });
  note?.addEventListener('input', () => {
    commit(transitionCantinho(state, { type: 'definir-recado', value: note.value }));
  });
  clear?.addEventListener('click', () => commit(transitionCantinho(state, 'apagar-recado'), 'Recado apagado neste aparelho.'));
  document.addEventListener('visibilitychange', () => { root.dataset.pageHidden = document.hidden ? 'true' : 'false'; }, { passive: true });
  render();
  announce(`${labels[state.lampiao]}. O recado fica somente neste aparelho.`);
  return true;
}

export { labels };
