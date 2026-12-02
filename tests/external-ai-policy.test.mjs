import assert from 'node:assert/strict';
import test from 'node:test';
import { canOfferExternalQuestion } from '../js/companion/external-ai-policy.js';

test('permite somente perguntas digitadas, comuns e não pessoais', () => {
  assert.equal(canOfferExternalQuestion('Qual é a diferença entre massa e peso?'), true);
  assert.equal(canOfferExternalQuestion('Como funciona a fotossíntese?'), true);
  assert.equal(canOfferExternalQuestion(''), false);
  assert.equal(canOfferExternalQuestion('x'.repeat(501)), false);
  assert.equal(canOfferExternalQuestion(null), false);
});

test('bloqueia sinais comuns de dados pessoais ou do casal', () => {
  for (const question of [
    'O que temos guardado sobre música e piano?',
    'Como começou nossa história?',
    'O que você lembra sobre Emilly?',
    'Meu relacionamento está passando por uma fase difícil',
    'What did I save in our chat?',
  ]) {
    assert.equal(canOfferExternalQuestion(question), false, question);
  }
});

test('bloqueia voz e pedidos de estudo mesmo quando a pergunta é genérica', () => {
  assert.equal(canOfferExternalQuestion('Como funciona a fotossíntese?', { fromVoice: true }), false);
  assert.equal(canOfferExternalQuestion('Como funciona a fotossíntese?', { studyRequest: true }), false);
});
