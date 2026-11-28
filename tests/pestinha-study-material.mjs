import assert from 'node:assert/strict';
import { getStudyMaterial } from '../js/companion/knowledge-base.js';

const photosynthesis = getStudyMaterial('Me explica a fotossíntese');
assert.equal(photosynthesis?.title, 'Fotossíntese');
assert.equal(photosynthesis?.diagram?.type, 'flow');
assert(photosynthesis.diagram.nodes.length >= 3);

const gravity = getStudyMaterial('Me explica gravidade');
assert.equal(gravity?.diagram?.type, 'outline');
assert.equal(getStudyMaterial('Me explica uma coisa'), null);

const waterCycle = getStudyMaterial('Me fala sobre o ciclo da água');
assert.equal(waterCycle?.diagram?.type, 'cycle');

const comparison = getStudyMaterial('Compara mitose e meiose', 'Diferenças entre os dois processos.');
assert.equal(comparison?.intent, 'compare');
assert.equal(comparison?.diagram?.type, 'compare');
assert.equal(comparison.diagram.items.length, 2);

const foodChain = getStudyMaterial('Desenha um esquema da cadeia alimentar');
assert.equal(foodChain?.diagram?.type, 'flow');

assert.equal(getStudyMaterial('Como começou nossa história?'), null);
console.log('OK — material de estudo local, esquemas de processo/ciclo e comparação sem misturar memória pessoal.');
