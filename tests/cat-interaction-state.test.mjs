import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CAT_PROFILES, CAT_STATE_STORAGE_KEY, CAT_STATES } from '../js/cat-gallery.js';

const source = await readFile(new URL('../js/cat-gallery.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../css/family-areas.css', import.meta.url), 'utf8');

assert.deepEqual(Object.keys(CAT_STATES), ['curioso', 'brincando', 'dormindo', 'fome', 'piano']);
assert.equal(CAT_STATE_STORAGE_KEY, 'nt-cat-gallery-states-v1');
assert.equal(CAT_PROFILES.length, 6);
assert.match(source, /card\.dataset\.catState = state/);
assert.match(source, /aria-pressed/);
assert.match(source, /writeStateMap\(catStates\)/);
assert.doesNotMatch(source, /fetch\(|WebSocket|XMLHttpRequest|getUserMedia/);
assert.match(css, /\.cat-state-button\[aria-pressed="true"\]/);
assert.match(css, /prefers-reduced-motion:\s*reduce/);
console.log('OK — gatinhos têm estados locais selecionáveis, acessíveis e separados das fotos.');
