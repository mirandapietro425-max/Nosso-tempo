import assert from 'node:assert/strict';
import { getPhotoEffects } from '../js/photo-effects.js';

const effects = getPhotoEffects();
assert.deepEqual(effects.map(effect => effect.id), ['natural', 'warm', 'vintage', 'mono', 'dreamy']);
assert.equal(effects[0].filter, 'none');
assert.match(effects.find(effect => effect.id === 'warm').label, /Dourado/);
console.log('OK — catálogo de efeitos de foto local e opção natural verificados.');
