import { applyPetCareAction, getCareActionLabel, getCarePresence, getCareReaction, normalizePetCareState, PET_CARE_STORAGE_KEY } from './pet-care.js';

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
  const cooldowns = new Map();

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
    const presence = getCarePresence(values);
    const card = root.querySelector(`[data-care-profile="${person}"]`);
    if (card) {
      card.dataset.careMood = presence.mood;
      const mood = card.querySelector('[data-care-mood]');
      if (mood) mood.textContent = presence.label;
    }
    for (const metric of ['bond', 'energy', 'joy']) {
      const value = root.querySelector(`[data-care-value="${person}-${metric}"]`);
      const bar = root.querySelector(`[data-care-bar="${person}-${metric}"]`);
      if (value) value.textContent = `${values[metric]}%`;
      if (bar) bar.style.width = `${values[metric]}%`;
      if (bar) bar.setAttribute('aria-valuenow', String(values[metric]));
    }
    const reaction = root.querySelector(`[data-care-reaction="${person}"]`);
    if (reaction) {
      const labels = { carinho: 'O abraço chegou e deixou o avatar feliz.', brincar: 'A aventura rendeu uma história nova!', lanche: 'A surpresa virtual trouxe energia.', descanso: 'A noite tranquila renovou a energia.' };
      reaction.textContent = labels[values.lastAction] || 'Pronto para uma aventura, uma surpresa ou uma noite tranquila.';
    }
  }

  for (const person of ['emilly', 'pietro']) paint(person);
  void applyViewerProfile();

  root.addEventListener('click', event => {
    const button = event.target.closest('[data-care-person][data-care-action]');
    if (!button || !root.contains(button)) return;
    const { carePerson: person, careAction: action } = button.dataset;
    const cooldownKey = `${person}:${action}`;
    if (cooldowns.has(cooldownKey)) return;
    cooldowns.set(cooldownKey, window.setTimeout(() => cooldowns.delete(cooldownKey), 700));
    const next = applyPetCareAction(state, person, action);
    if (next[person].lastAction !== action) return;
    state = next;
    writeLocalState(state);
    paint(person);
    const bubble = root.querySelector(`[data-care-reaction="${person}"]`);
    if (bubble) bubble.textContent = getCareReaction(person, action);
    const mood = root.querySelector(`[data-care-presence="${person}"] [data-care-mood]`);
    if (mood) mood.textContent = `Agora está ${getCareActionLabel(action)}.`;
    button.classList.remove('is-reacting');
    void button.offsetWidth;
    button.classList.add('is-reacting');
    window.setTimeout(() => button.classList.remove('is-reacting'), 650);
  });
}
