import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getCarePresence, normalizePetCareState } from '../js/pet-care.js';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const avatarCare = await readFile(new URL('../js/avatar-care.js', import.meta.url), 'utf8');

const legacy = normalizePetCareState({
  emilly: { bond: 72, energy: 84, joy: 68 },
  pietro: { lastAction: 'acao-antiga', energy: 84, joy: 68 },
});
assert.equal(legacy.emilly.lastAction, '');
assert.equal(legacy.pietro.lastAction, '');
assert.deepEqual(getCarePresence(legacy.emilly), { mood: 'tranquilo', label: 'tranquilo e presente' });
assert.deepEqual(getCarePresence(legacy.pietro), { mood: 'tranquilo', label: 'tranquilo e presente' });
assert.deepEqual(Object.keys(legacy.emilly).sort(), ['bond', 'energy', 'joy', 'lastAction', 'updatedAt']);

const presenceIndicators = html.match(/<p class="avatar-care-presence"[^>]*role="status"[^>]*aria-live="polite"[^>]*>/g) || [];
const reactions = html.match(/<p class="avatar-care-reaction"[^>]*>/g) || [];
assert.equal(presenceIndicators.length, 2);
assert.equal(reactions.length, 2);
assert.ok(reactions.every(tag => !/role="status"|aria-live/.test(tag)), 'a reação não deve criar um segundo anúncio');
assert.match(avatarCare, /if \(mood\) mood\.textContent = presence\.label/);
console.log('OK — saves legados e anúncios do cuidado permanecem compatíveis e não duplicados.');
