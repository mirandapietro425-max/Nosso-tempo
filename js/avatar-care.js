import { applyPetCareAction, getCareReaction, normalizePetCareState, PET_CARE_STORAGE_KEY } from './pet-care.js';

function readLocalState() {
  try {
    return normalizePetCareState(JSON.parse(localStorage.getItem(PET_CARE_STORAGE_KEY) || '{}'));
  } catch (_) {
    return normalizePetCareState(null);
  }
}

function writeLocalState(state) {
  try { localStorage.setItem(PET_CARE_STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
}

export function initAvatarCare() {
  const root = document.getElementById('sec-avatares');
  if (!root || root.dataset.careReady === 'true') return;
  root.dataset.careReady = 'true';
  let state = readLocalState();

  async function applyViewerProfile() {
    try {
      const response = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) return;
      const identity = await response.json();
      const viewer = identity?.user?.id;
      if (!['pietro', 'emilly'].includes(viewer)) return;
      const caredPerson = viewer === 'pietro' ? 'emilly' : 'pietro';
      root.querySelectorAll('[data-care-profile]').forEach(card => {
        card.hidden = card.dataset.careProfile !== caredPerson;
      });
      const note = root.querySelector('[data-care-profile-note]');
      if (note) note.textContent = `Você está como ${viewer === 'pietro' ? 'Pietro' : 'Emilly'}. Aqui aparece ${caredPerson === 'emilly' ? 'a Emilly' : 'o Pietro'} para você cuidar e surpreender.`;
    } catch (_) {
      // Sem identidade confirmada, os dois cards continuam disponíveis no aparelho.
    }
  }

  function paint(person) {
    const values = state[person];
    for (const metric of ['bond', 'energy', 'joy', 'hunger']) {
      const value = root.querySelector(`[data-care-value="${person}-${metric}"]`);
      const bar = root.querySelector(`[data-care-bar="${person}-${metric}"]`);
      if (value) value.textContent = `${values[metric]}%`;
      if (bar) bar.style.width = `${values[metric]}%`;
      if (bar) bar.setAttribute('aria-valuenow', String(values[metric]));
    }
    const reaction = root.querySelector(`[data-care-reaction="${person}"]`);
    if (reaction) {
      const labels = { carinho: 'O abraço chegou e deixou o avatar feliz.', brincar: 'A aventura rendeu uma história nova!', lanche: 'A surpresa virtual trouxe energia.', alimentar: 'A refeição trouxe energia e aconchego.', descanso: 'A noite tranquila renovou a energia.', descansar: 'A noite tranquila renovou a energia.' };
      reaction.textContent = labels[values.lastAction] || 'Pronto para uma aventura, uma surpresa ou uma noite tranquila.';
    }
  }

  function setAvatarStatus(person, text, stateName = 'disponivel') {
    const status = root.querySelector(`[data-avatar-status="${person}"]`);
    const card = root.querySelector(`[data-care-profile="${person}"]`);
    if (status) status.textContent = text;
    if (card) card.dataset.avatarState = stateName;
  }

  for (const person of ['emilly', 'pietro']) paint(person);
  void applyViewerProfile();

  window.addEventListener('pestinha:watch-invite', event => {
    if (event.detail?.from === 'pietro') {
      setAvatarStatus('emilly', 'Pietro enviou um vídeo para você · abra o Cinema.', 'recebeu-video');
    }
  });

  root.addEventListener('click', event => {
    const card = event.target.closest('[data-care-profile="emilly"]');
    if (card && !event.target.closest('button') && card.dataset.avatarState === 'recebeu-video') {
      window._wpOpen?.();
      return;
    }
    const button = event.target.closest('[data-care-person][data-care-action]');
    if (!button || !root.contains(button)) return;
    const { carePerson: person, careAction: action } = button.dataset;
    const next = applyPetCareAction(state, person, action);
    if (next[person].lastAction !== action) return;
    state = next;
    writeLocalState(state);
    paint(person);
    const bubble = root.querySelector(`[data-care-reaction="${person}"]`);
    if (bubble) bubble.textContent = getCareReaction(person, action);
    button.classList.remove('is-reacting');
    void button.offsetWidth;
    button.classList.add('is-reacting');
    window.setTimeout(() => button.classList.remove('is-reacting'), 650);
  });

  root.addEventListener('keydown', event => {
    if (!['Enter', ' '].includes(event.key)) return;
    const card = event.target.closest('[data-care-profile="emilly"]');
    if (card?.dataset.avatarState === 'recebeu-video') {
      event.preventDefault();
      window._wpOpen?.();
    }
  });
}
