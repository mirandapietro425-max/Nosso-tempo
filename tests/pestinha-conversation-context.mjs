import assert from 'node:assert/strict';
import { buildContextualQuestion } from '../js/companion/conversation-context.js';

const previous = [{ role: 'user', text: 'Me explica fotossíntese.' }];
const followUps = [
  'Me explica isso',
  'Me explica isso de outro jeito',
  'Me dá um exemplo',
  'Me mostra outro exemplo',
  'Me explica isso de novo',
  'Faz um desenho disso',
];
for (const question of followUps) {
  const combined = buildContextualQuestion(previous, question);
  assert.notEqual(combined, question, question);
  assert(combined.includes('fotossíntese'), question);
}
assert.equal(buildContextualQuestion(previous, 'Qual é a capital do Brasil?'), 'Qual é a capital do Brasil?');
assert.equal(buildContextualQuestion(previous, 'Pesquisa no Google sobre energia solar'), 'Pesquisa no Google sobre energia solar');

const afterCommand = [{ role: 'user', text: 'Abre o cinema' }];
assert.equal(buildContextualQuestion(afterCommand, 'Me explica isso'), 'Me explica isso');
console.log('OK — continuações de estudo recuperam o tópico sem herdar pesquisa ou comandos de navegação.');
