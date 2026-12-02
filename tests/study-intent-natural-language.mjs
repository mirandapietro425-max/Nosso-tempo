import assert from 'node:assert/strict';
import { classifyStudyFollowUp, classifyStudyIntent } from '../js/companion/study-intent.js';
import { requiresFreshInformation, shouldUseFreshInformationRoute } from '../js/companion/current-info.js';

const followUps = [
  ['não entendi, explica de outro jeito', 'simplify'],
  ['pode explicar de outra forma?', 'simplify'],
  ['pode explicar mais devagar?', 'simplify'],
  ['não consegui acompanhar', 'simplify'],
  ['consegue simplificar isso?', 'simplify'],
  ['mais simples', 'simplify'],
  ['mais na prática?', 'example'],
  ['me dá mais exemplos', 'example'],
  ['repete essa parte', 'repeat'],
  ['repita esse trecho', 'repeat'],
  ['faz outro resumo disso', 'summary'],
  ['continua daqui', 'explain'],
];

for (const [text, intent] of followUps) {
  const result = classifyStudyFollowUp(text);
  assert.ok(result, `Deve reconhecer o follow-up: ${text}`);
  assert.equal(result.intent, intent, `A intenção deve ser preservada: ${text}`);
  assert.equal(result.isStudyRequest, true);
  assert.equal(result.requiresContext, true, 'follow-ups nunca dispensam contexto recente');
}

for (const text of [
  '',
  'tudo bem?',
  'vamos conversar',
  'como você está?',
  'não entendi',
  'não quero estudar agora',
  'obrigado pela explicação',
  'hoje o trânsito estava complicado',
  'abre o cinema',
]) {
  assert.equal(classifyStudyFollowUp(text), null, `Não deve inventar contexto para: ${text}`);
}

assert.equal(classifyStudyIntent('me explica fotossíntese').intent, 'explain');
assert.equal(classifyStudyIntent('hoje o trânsito estava complicado').isStudyRequest, false);
assert.equal(classifyStudyIntent('não quero estudar agora').isStudyRequest, false);

const currentStudyQuestion = 'Me explica as últimas notícias sobre astronomia';
const currentStudyIntent = classifyStudyIntent(currentStudyQuestion);
assert.equal(currentStudyIntent.isStudyRequest, true);
assert.equal(requiresFreshInformation(currentStudyQuestion), true);
assert.equal(shouldUseFreshInformationRoute(currentStudyQuestion, currentStudyIntent), false);
assert.equal(shouldUseFreshInformationRoute('Qual é o preço do dólar hoje?', { isStudyRequest: false }), true);

console.log('OK — follow-ups coloquiais continuam exigindo contexto e conversa comum não vira pedido de estudo.');
