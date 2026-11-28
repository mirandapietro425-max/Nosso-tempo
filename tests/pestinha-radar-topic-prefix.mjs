import assert from 'node:assert/strict';
import { searchRadarPracticeQuestion, clearRadarKnowledgeCache } from '../js/companion/radar-knowledge.js';

// Regressão: o comando do pedido ("Me passa uma questão de…") precisa ser removido com ou sem
// acento. Quando não era, a frase inteira virava "tópico" e o verbo "passa" pontuava no enunciado
// de -02 ("Um móvel passa de x…"), fazendo -02 vencer -01 sem relação com o assunto pedido.
const pack = [
  {
    id: 'm45-fis-cinematica-01',
    topic: 'Cinemática', subtopic: 'referencial e repouso',
    prompt: 'Um elevador sobe verticalmente a 2 m/s. Qual é a velocidade da pessoa em relação ao elevador e ao prédio?',
    options: ['0 m/s e +2 m/s', '+2 m/s e 0 m/s', '-2 m/s e +2 m/s', '0 m/s e -2 m/s'], answer: 0,
    explanation: 'A pessoa está em repouso no referencial do elevador.',
    origin: 'autoral/similar', contentId: 'fis-cinematica', skill: 'identificar a dependência do movimento em relação ao referencial',
  },
  {
    id: 'm45-fis-cinematica-02',
    topic: 'Cinemática', subtopic: 'posição e deslocamento',
    prompt: 'Um móvel passa de x = -4 m para x = 11 m. Qual é o deslocamento?',
    options: ['-15 m', '-7 m', '+15 m', '+7 m'], answer: 2,
    explanation: 'O deslocamento é a posição final menos a inicial.',
    origin: 'autoral/similar', contentId: 'fis-cinematica', skill: 'calcular deslocamento com posições orientadas',
  },
];
const fetchPack = async url => {
  assert.ok(String(url).endsWith('/public/questions/fisica/fis-cinematica.json'));
  return { ok: true, text: async () => JSON.stringify(pack) };
};

const phrases = [
  'Me passa uma questão de cinemática',          // a falha original (acentuada)
  'Me passa uma questao de cinematica',          // sem acento
  'ME PASSA UMA QUESTÃO DE CINEMÁTICA',          // caixa alta
  'Dá uma questão de cinemática',                // "dá"
  'Faça um exercício de cinemática',             // "faça" + "exercício"
  'Me passa uma questa\u0303o de cinema\u0301tica', // Unicode decomposto (NFD), comum em teclados/colagens
];
for (const phrase of phrases) {
  clearRadarKnowledgeCache();
  const first = await searchRadarPracticeQuestion(phrase, {}, { choiceIndex: 0, fetch: fetchPack });
  assert.equal(first?.quiz?.id, 'm45-fis-cinematica-01', 'primeira questão: ' + JSON.stringify(phrase));

  clearRadarKnowledgeCache();
  const next = await searchRadarPracticeQuestion(phrase, {}, {
    choiceIndex: 0, excludeQuestionIds: ['m45-fis-cinematica-01'], fetch: fetchPack,
  });
  assert.equal(next?.quiz?.id, 'm45-fis-cinematica-02', 'próxima questão: ' + JSON.stringify(phrase));
}

console.log('OK — pedido de questão do Radar ignora o comando com ou sem acento e escolhe pelo assunto, em ordem determinística.');
