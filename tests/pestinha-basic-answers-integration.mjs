import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { answerBasicQuestion } from '../js/companion/basic-answers.js';

assert.equal(answerBasicQuestion('2 + 2'), 'O resultado é 4.');
assert.equal(answerBasicQuestion('Qual é a capital do Brasil?'), 'A capital do Brasil é Brasília, no Distrito Federal.');
assert.equal(answerBasicQuestion('Como adicionar música Photograph?'), null);

const companion = readFileSync(new URL('../js/companion/companion.js', import.meta.url), 'utf8');
assert.match(companion, /import \{ answerBasicQuestion \} from '\.\/basic-answers\.js'/);
const generalKnowledge = companion.indexOf('answerFromKnowledge(contextualQuestion)');
const deterministicKnowledge = companion.indexOf('answerBasicQuestion(contextualQuestion)');
assert.ok(generalKnowledge >= 0 && deterministicKnowledge > generalKnowledge, 'A camada local deve complementar o conhecimento temático, não substituí-lo.');
assert.match(companion, /function responseFor\(question\)[\s\S]*?if \(\/\^\(oi\|ola\|e ai\|bom dia/);
console.log('OK — respostas factuais determinísticas, conexão ao roteador local e saudação reconhecida.');
