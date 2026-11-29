export const PET_CARE_STORAGE_KEY = 'nosso-tempo.pet-care.v1';
export const CARE_PEOPLE = Object.freeze(['emilly', 'pietro']);

const INITIAL = Object.freeze({ bond: 42, energy: 78, joy: 66, hunger: 68, lastAction: '', updatedAt: 0 });
const ACTIONS = Object.freeze({
  carinho: { bond: 4, energy: 0, joy: 3, hunger: 0, message: 'recebeu um abraço à distância e sorriu.' },
  brincar: { bond: 2, energy: -7, joy: 8, hunger: -5, message: 'inventou uma aventura e voltou cheio de histórias.' },
  lanche: { bond: 1, energy: 6, joy: 3, hunger: 14, message: 'recebeu uma surpresa preparada com carinho.' },
  alimentar: { bond: 1, energy: 6, joy: 3, hunger: 14, message: 'recebeu uma refeição preparada com carinho.' },
  descanso: { bond: 0, energy: 10, joy: 1, hunger: -2, message: 'teve uma noite tranquila e recuperou energia.' },
  descansar: { bond: 0, energy: 10, joy: 1, hunger: -2, message: 'teve uma noite tranquila e recuperou energia.' },
});

const clamp = value => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));

function cleanPerson(value) {
  if (!value || typeof value !== 'object') return { ...INITIAL };
  return {
    bond: clamp(value.bond),
    energy: clamp(value.energy),
    joy: clamp(value.joy),
    hunger: clamp(value.hunger ?? INITIAL.hunger),
    lastAction: Object.hasOwn(ACTIONS, value.lastAction) ? value.lastAction : '',
    updatedAt: Number.isFinite(Number(value.updatedAt)) ? Math.max(0, Number(value.updatedAt)) : 0,
  };
}

export function normalizePetCareState(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return Object.fromEntries(CARE_PEOPLE.map(person => [person, cleanPerson(source[person])]));
}

export function applyPetCareAction(currentState, person, action, timestamp = Date.now()) {
  const state = normalizePetCareState(currentState);
  const effect = ACTIONS[action];
  if (!CARE_PEOPLE.includes(person) || !effect) return state;
  const current = state[person];
  state[person] = {
    bond: clamp(current.bond + effect.bond),
    energy: clamp(current.energy + effect.energy),
    joy: clamp(current.joy + effect.joy),
    hunger: clamp(current.hunger + effect.hunger),
    lastAction: action,
    updatedAt: Math.max(0, Number(timestamp) || 0),
  };
  return state;
}

export function getCareReaction(person, action) {
  const name = person === 'emilly' ? 'A Emilly' : person === 'pietro' ? 'O Pietro' : 'O avatar';
  const effect = ACTIONS[action];
  return effect ? `${name} ${effect.message}` : '';
}
