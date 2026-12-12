import assert from 'node:assert/strict';
import { answerFromKnowledge, getKnowledgeStats } from '../js/companion/knowledge-base.js';
import { answerBasicQuestion, getBasicAnswerStats } from '../js/companion/basic-answers.js';

const cases = [
  ['o que é ansiedade antes de uma prova?', /Antes de uma prova/],
  ['como eu estudo sem me distrair?', /atenção|estudo/i],
  ['como saber se um link é golpe?', /Desconfia|endereço/i],
  ['me explica mitocôndria', /Mitocôndrias/],
  ['me dá um exemplo', /energia|ATP|célula/i],
  ['o que é ligação covalente?', /compartilham/],
  ['como pedir desculpas?', /Reconhece|desculpas/i],
  ['como organizar uma tarefa grande?', /Divide|etapas/i],
  ['o que é criatividade?', /Criatividade/],
  ['o que é fato e opinião?', /Fato|opinião/i],
  ['qual é a capital do Brasil?', /Brasília/],
  ['quantos planetas existem no Sistema Solar?', /oito planetas/i],
  ['qual é o maior planeta?', /Júpiter/],
  ['qual é a fórmula da água?', /H₂O/],
  ['quanto é 2 + 2?', /2 \+ 2 = 4/],
  ['como falar em público?', /falar em público|apresentação/i],
  ['o que faço quando não consigo dormir?', /dormir|sono/i],
  ['por que o céu muda de cor?', /atmosfera|azul/i],
  ['qual a diferença entre mas e mais?', /contraste|quantidade/i],
  ['como limpar o celular?', /armazenamento|arquivos/i],
  ['como calcular uma média?', /média aritmética|soma|divide/i],
  ['me ajuda a estudar matemática', /matemática|dúvida|exemplo/i],
  ['como organizar meu quarto?', /quarto|bagunça|objetos/i],
];

assert.ok(getKnowledgeStats().topics >= 324, 'a base expandida deve permanecer carregada');
for (const [question, expected] of cases) {
  const answer = answerFromKnowledge(question);
  assert.ok(answer, `sem resposta para: ${question}`);
  assert.match(answer, expected, `resposta inadequada para: ${question}\n${answer}`);
}

assert.equal(answerFromKnowledge('uma pergunta sem conceito conhecido'), null, 'pergunta desconhecida deve ter fallback honesto');
assert.equal(answerFromKnowledge('me dá um exemplo'), null, 'continuação sem contexto não deve reutilizar uma resposta velha');

assert.ok(getBasicAnswerStats().facts >= 20, 'a camada básica deve conter fatos locais');
assert.match(answerBasicQuestion('quanto é 48 / 6?') || '', /8/);
assert.match(answerBasicQuestion('quanto é 12,5 + 2,5?') || '', /15/);
assert.match(answerBasicQuestion('converta 2 km para metros') || '', /2000/);
assert.match(answerBasicQuestion('quantos minutos tem uma hora?') || '', /60/);

// A busca temática continua tolerante a erros e mantém contexto de continuação.
const typoAnswer = answerFromKnowledge('o que é fotossintesse?');
assert.match(typoAnswer || '', /Fotossíntese/i);
const gravityAnswer = answerFromKnowledge('o que é gravidade?');
assert.match(gravityAnswer || '', /Gravidade/i);
const whyAnswer = answerFromKnowledge('por que isso acontece?');
assert.match(whyAnswer || '', /gravidade|massa|curvatura/i);
const exampleAnswer = answerFromKnowledge('me dá um exemplo');
assert.match(exampleAnswer || '', /bola|Lua/i);

console.log(`OK — ${cases.length} perguntas naturais e continuações respondidas pela base local.`);
