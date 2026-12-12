import assert from 'node:assert/strict';
import { findLearnedCorrection, rememberCorrection, normalizeCorrectionQuestion } from '../js/companion/correction-learning.js';

assert.equal(normalizeCorrectionQuestion('  Qual é a RESPOSTA?  '), 'qual e a resposta');
let corrections = [];
corrections = rememberCorrection(corrections, {
  question: 'Qual é a capital do Brasil?',
  answer: 'Brasília.',
  speaker: 'Pietro',
  createdAt: 100,
});
assert.equal(corrections.length, 1);
assert.equal(findLearnedCorrection(corrections, 'Qual e a capital do Brasil!', 'Pietro')?.answer, 'Brasília.');
assert.equal(findLearnedCorrection(corrections, 'Qual é a capital do Brasil?', 'Emilly'), null);
assert.equal(findLearnedCorrection(corrections, 'Qual é a capital do Brasil e por quê?', 'Pietro'), null);
assert.equal(rememberCorrection(corrections, { question: 'Oi', answer: 'Olá', speaker: 'Pietro' }).length, 1);
corrections = rememberCorrection(corrections, {
  question: 'Qual é a capital do Brasil?',
  answer: 'A capital brasileira é Brasília.',
  speaker: 'Pietro',
  createdAt: 200,
});
assert.equal(corrections.length, 1, 'Uma correção nova da mesma pergunta substitui a anterior.');
assert.equal(findLearnedCorrection(corrections, 'Qual é a capital do Brasil?', 'Pietro')?.answer, 'A capital brasileira é Brasília.');
console.log('OK — correções explícitas, correspondência exata normalizada e isolamento por perfil.');
