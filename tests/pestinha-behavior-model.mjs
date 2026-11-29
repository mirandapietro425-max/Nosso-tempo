import assert from 'node:assert/strict';
import { classifyBehavior, getBehaviorModelStats } from '../js/companion/behavior-model.js';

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
const stats = getBehaviorModelStats();
assert.equal(stats.examples, 77);
assert.equal(stats.labels, 10);
console.log('OK — classificador local reconhece 10 comportamentos e evita capturar pergunta factual genérica.');
