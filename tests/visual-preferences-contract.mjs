import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filterPetalElements, isPetalEmoji } from '../js/motion-preferences.js';

assert.equal(isPetalEmoji('🌸'), true);
assert.equal(isPetalEmoji('🎉'), false);
assert.equal(isPetalEmoji('❤️'), false);
assert.equal(isPetalEmoji('✌️'), false);
assert.deepEqual(
  filterPetalElements(['🌸', '🎉', '🌷', '✨', '💐', '❤️', '✌️'], false),
  ['🎉', '✨', '❤️', '✌️'],
  'desligar pétalas deve preservar outros efeitos de evento',
);
assert.deepEqual(filterPetalElements(['🌸', '🎉'], true), ['🌸', '🎉']);
assert.deepEqual(filterPetalElements(null, false), []);

const source = relativePath => readFileSync(new URL(relativePath, import.meta.url), 'utf8');
const preferences = source('../js/visual-preferences.js');
const app = source('../js/app.js');
const experience = source('../js/experience.js');
const css = source('../css/animations.css');

assert.match(preferences, /document\.documentElement\.dataset\.petals = petalsMode/);
assert.match(preferences, /syncPetals\(state\.petals, effectiveMode\)/);
assert.match(preferences, /setProperty\('--drift'/, 'a deriva da pétala deve corresponder à variável usada por petalFall');
assert.match(app, /filterPetalElements\(evento\.elements, document\.documentElement\.dataset\.petals !== 'off'\)/);
assert.match(app, /motionMode === 'off' \|\| document\.hidden/);
assert.match(experience, /filterPetalElements\(config\.elements, document\.documentElement\.dataset\.petals !== 'off'\)/);
assert.match(experience, /_motionMode === 'off' \|\| document\.hidden/);
assert.match(css, /\.site-petal\s*\{[^}]*animation:\s*petalFall/s);
assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.site-petal/);

console.log('OK — toggle local, efeitos florais, estilo e movimento reduzido verificados.');
