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

  function paint(person) {
    const values = state[person];
    for (const metric of ['bond', 'energy', 'joy']) {
      const value = root.querySelector(`[data-care-value="${person}-${metric}"]`);
      const bar = root.querySelector(`[data-care-bar="${person}-${metric}"]`);
      if (value) value.textContent = `${values[metric]}%`;
      if (bar) bar.style.width = `${values[metric]}%`;
      if (bar) bar.setAttribute('aria-valuenow', String(values[metric]));
    }
    const reaction = root.querySelector(`[data-care-reaction="${person}"]`);
    if (reaction) {
      const labels = { carinho: 'Um carinho deixou o avatar feliz.', brincar: 'A brincadeira foi divertida!', lanche: 'O lanchinho virtual deu energia.', descanso: 'Um descanso renovou a energia.' };
      reaction.textContent = labels[values.lastAction] || 'Pronto para um carinho, uma brincadeira ou uma pausa.';
    }
  }

  for (const person of ['emilly', 'pietro']) paint(person);

  root.addEventListener('click', event => {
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
}
