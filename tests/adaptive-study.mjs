import assert from 'node:assert/strict';
import { chooseStudyAdaptation, makeStudyVerification, recordStudyDifficulty } from '../js/companion/adaptive-study.js';

const board = {
  title: 'Mitose × Meiose',
  summary: 'Duas formas de divisão celular.',
  diagram: { type: 'compare', items: [
    { label: 'Mitose', detail: 'Origina duas células semelhantes.' },
    { label: 'Meiose', detail: 'Origina células haploides e aumenta a variabilidade.' },
  ] },
};
const adaptation = chooseStudyAdaptation(board);
assert.equal(adaptation.strategy, 'lado-a-lado');
assert.match(adaptation.text, /Mitose/);
assert.match(makeStudyVerification(board), /principal diferença/);
const difficulty = recordStudyDifficulty({}, board, false);
assert.equal(difficulty['mitose × meiose'].unclear, 1);
assert.equal(difficulty['mitose × meiose'].lastStrategy, 'lado-a-lado');
console.log('OK — ensino adaptativo local escolhe outra abordagem e registra dificuldade sem rede.');
