import assert from 'node:assert/strict';
import { classifyStudyIntent, classifyStudyFollowUp, extractStudyTopic, getStudyIntentStats } from '../js/companion/study-intent.js';

const cases = [
  ['Me explica a fotossíntese', 'explain'],
  ['Me fala sobre o ciclo da água', 'explain'],
  ['Faz um resumo da Segunda Guerra Mundial', 'summary'],
  ['Me dá um exemplo de porcentagem', 'example'],
  ['Desenha um esquema da cadeia alimentar', 'diagram'],
  ['Compara mitose e meiose', 'compare'],
  ['Pesquisa no Google sobre astronomia', 'research'],
  ['O que é gravidade?', 'question'],
  ['Como ocorre um eclipse?', 'question'],
];
for (const [input, expected] of cases) {
  const result = classifyStudyIntent(input);
  assert.equal(result.intent, expected, input);
  assert.equal(result.isStudyRequest, true);
}
assert.equal(classifyStudyIntent('vamos brincar').intent, 'other');
assert.equal(extractStudyTopic('Me explica a fotossíntese'), 'fotossintese');
assert.equal(extractStudyTopic('Faz um resumo da Segunda Guerra Mundial'), 'segunda guerra mundial');
assert.equal(extractStudyTopic('Desenha um mapa mental de biologia'), 'biologia');
const stats = getStudyIntentStats();
assert(stats.examples >= 100);
assert(stats.categories >= 7);
const practice = classifyStudyIntent('Me passa uma questão de cinemática');
assert.equal(practice.intent, 'practice');
assert.equal(practice.isStudyRequest, true);
const geographyQuiz = classifyStudyIntent('quiz de geografia');
assert.equal(geographyQuiz.intent, 'practice');
assert.equal(extractStudyTopic('quiz de geografia'), 'geografia');
assert.equal(classifyStudyFollowUp('quiz de geografia'), null, 'tema explícito não é follow-up');
assert.notEqual(classifyStudyIntent('O que é uma questão de física?').intent, 'practice');
assert.equal(classifyStudyFollowUp('repete')?.intent, 'repeat');
assert.equal(classifyStudyFollowUp('explica mais simples')?.intent, 'simplify');
assert.equal(classifyStudyFollowUp('faz um quiz disso')?.intent, 'practice');
assert.equal(classifyStudyFollowUp('Mais um exemplo disso')?.intent, 'example');
assert.equal(classifyStudyFollowUp('e por quê?')?.intent, 'explain');
assert.equal(classifyStudyFollowUp('faz um mapa mental disso')?.intent, 'diagram');
assert.equal(classifyStudyFollowUp('me explica fotossíntese'), null, 'um pedido com tema deve manter o classificador normal');

console.log('OK — intents de estudo, follow-ups contextuais, extração do tema e abstenção para conversa comum.');
