import assert from 'node:assert/strict';
import { classifyBehavior, decideBehavior, getBehaviorModelStats } from '../js/companion/behavior-model.js';
import { evaluateBehaviorClassifier } from '../js/companion/behavior-metrics.js';

const cases = [
  ['Oi Soso, tudo bem?', 'greeting'],
  ['Valeu pela ajuda', 'gratitude'],
  ['Não entendi, como assim?', 'confusion'],
  ['Isso não funcionou de novo', 'frustration'],
  ['Agora funcionou, gostei', 'praise'],
  ['Hoje estou triste', 'sadness'],
  ['Me dá um exemplo prático', 'request_example'],
  ['Explica de um jeito mais simples', 'request_simplify'],
  ['Quero mais detalhes sobre isso', 'request_details'],
  ['Oi Soso, cheguei', 'greeting'],
  ['Não peguei essa ideia', 'confusion'],
  ['Mandou bem', 'praise'],
  ['Resume sem complicar', 'request_simplify'],
];
for (const [input, expected] of cases) {
  const result = classifyBehavior(input);
  assert.equal(result.label, expected, input);
  assert(result.confidence >= 0.5, 'A classificação conhecida deve ter confiança mínima.');
}
assert.equal(classifyBehavior('Qual é a capital do Brasil?').label, 'unknown');
assert.equal(decideBehavior('Mandou bem').status, 'accepted');
assert.equal(decideBehavior('Qual é a capital do Brasil?').status, 'unknown');
assert.equal(decideBehavior('quero pizza').status, 'clarify');
assert.equal(classifyBehavior('Mandou bem').evidence.count >= 1, true);
const metrics = evaluateBehaviorClassifier([
  { input: 'Oi Soso, tudo bem?', expected: 'greeting' },
  { input: 'Mandou bem', expected: 'praise' },
  { input: 'Qual é a capital do Brasil?', expected: 'unknown' },
], classifyBehavior);
assert.equal(metrics.accuracy, 1);
assert.equal(metrics.coverage, 2 / 3);
assert.equal(metrics.abstentionRate, 1 / 3);
assert.equal(metrics.macroF1, 1);
const stats = getBehaviorModelStats();
assert.equal(stats.examples, 77);
assert.equal(stats.labels, 10);
console.log('OK — classificador local reconhece 10 comportamentos e evita capturar pergunta factual genérica.');
