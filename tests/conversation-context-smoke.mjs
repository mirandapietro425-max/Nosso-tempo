import assert from 'node:assert/strict';
import { buildContextualQuestion } from '../js/companion/conversation-context.js';

const history = [
  { role: 'user', text: 'Quando começamos a namorar?' },
  { role: 'assistant', text: 'Encontrei o registro do pedido de namoro.' },
  { role: 'user', text: 'E onde?' },
];
assert.match(buildContextualQuestion(history, 'E onde?'), /Quando começamos a namorar\?.*continuação: E onde\?/i);
assert.equal(buildContextualQuestion(history, 'Quero falar de outra coisa agora.'), 'Quero falar de outra coisa agora.');
assert.equal(buildContextualQuestion([{ role: 'user', text: 'Oi!' }], 'E quando?'), 'E quando?');
assert.equal(buildContextualQuestion([{ role: 'assistant', text: 'Olá!' }], 'E onde?'), 'E onde?');
assert.equal(buildContextualQuestion(history, 'Esta é uma pergunta completa e independente sobre outro assunto.'), 'Esta é uma pergunta completa e independente sobre outro assunto.');
console.log('OK — continuação contextual herda apenas perguntas anteriores válidas e não altera perguntas independentes.');
