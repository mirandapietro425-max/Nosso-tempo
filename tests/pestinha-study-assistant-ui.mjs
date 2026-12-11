import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const [html, styles, companion, knowledge, intent, externalAI, api, sw] = await Promise.all([
  read('../index.html'),
  read('../css/study-hub.css'),
  read('../js/companion/companion.js'),
  read('../js/companion/knowledge-base.js'),
  read('../js/companion/study-intent.js'),
  read('../js/companion/external-ai.js'),
  read('../api/soso-groq.js'),
  read('../sw.js'),
]);

const start = html.indexOf('<section id="sec-estudos"');
const end = html.indexOf('<!-- ── CINEMA EM DUPLA', start);
assert.ok(start >= 0 && end > start, 'Estúdio de Estudos deve continuar presente.');
const section = html.slice(start, end);

assert.match(section, /Assistente inteligente para aprender/);
assert.match(section, /Estúdio de <em>Estudos<\/em>/);
assert.doesNotMatch(section, /Soso|study-hub-hero|assets\/(?:soso|study-hub)/i,
  'a área de estudos não deve exibir nome/personagem ou ilustração da assistente');
assert.doesNotMatch(section, /<img\b|<figure\b/,
  'o Estúdio deve ser text-first, sem imagem decorativa da assistente');
assert.match(section, /id="study-question-form"/);
assert.match(section, /id="study-question-input"/);
assert.match(section, /id="study-question-mic"/);
assert.match(section, /aria-label="Falar uma pergunta para a IA"/);
assert.match(section, /<h3>Conversa com a IA<\/h3>/);
assert.match(section, /id="study-board-list"/);
assert.match(section, /data-study-timer/);
assert.match(html, /css\/study-hub\.css\?v=2/);
assert.doesNotMatch(styles, /study-hub-hero|study-hub-motif/);

assert.match(companion, /getStudyMaterial/);
assert.match(companion, /classifyStudyIntent/);
assert.match(companion, /document\.getElementById\('study-question-form'\)[\s\S]*?submitQuestion\(studyQuestionInput\?\.value\s*\|\|\s*'',\s*false,\s*'study-question-input'\)/,
  'o formulário neutro deve reutilizar o mesmo fluxo de conversa');
assert.match(companion, /const studyIntent = classifyStudyIntent\(question\)/);
assert.match(companion, /let material = getStudyMaterial\(studyQuestion, reply\)/);
assert.match(knowledge, /CURATED_CORPUS/);
assert.match(knowledge, /export function getStudyMaterial/);
assert.match(intent, /export function classifyStudyIntent/);

assert.match(externalAI, /requestConsent/);
assert.match(externalAI, /consent: true, question: normalizedQuestion/,
  'a consulta externa deve enviar apenas a pergunta após consentimento explícito');
assert.match(api, /body\.consent !== true/);
assert.match(api, /body\.question/);
assert.match(sw, /CACHE_VERSION = 'v120'/);
assert.match(sw, /'\/css\/study-hub\.css'/);

console.log('OK — Estúdio de Estudos neutro, sem mascote/ilustração, ligado ao mesmo motor de IA, histórico único e consulta externa com consentimento.');
