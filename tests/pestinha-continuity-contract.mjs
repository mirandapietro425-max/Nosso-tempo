import assert from 'node:assert/strict';
import {
  resolveLocalContinuity,
  buildContextualQuestion,
  CONTINUITY_REASONS,
} from '../js/companion/conversation-context.js';
import { findLearnedCorrection, rememberCorrection } from '../js/companion/correction-learning.js';

// Congela a entrada: módulos ES são estritos, então qualquer mutação lançaria TypeError.
function deepFreeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

// ---------------------------------------------------------------------------
// 1) Continuação: a pergunta curta herda o assunto anterior do USUÁRIO.
// ---------------------------------------------------------------------------
const fotossintese = deepFreeze([
  { role: 'user', text: 'Me explica fotossíntese.' },
  { role: 'assistant', text: 'SEGREDO-DO-ASSISTENTE: a fotossíntese converte luz em energia química.' },
  { role: 'user', text: 'Me explica isso de outro jeito' },
]);
const continuation = resolveLocalContinuity(fotossintese, 'Me explica isso de outro jeito');
assert.deepEqual(continuation, {
  kind: 'continuation',
  query: 'Me explica fotossíntese. — continuação: Me explica isso de outro jeito',
  original: 'Me explica isso de outro jeito',
  anchor: 'Me explica fotossíntese.',
  reason: 'follow-up-resolved',
});
// buildContextualQuestion continua sendo exatamente o `query` do contrato (compatibilidade).
assert.equal(buildContextualQuestion(fotossintese, 'Me explica isso de outro jeito'), continuation.query);
// A âncora vem só de mensagens do usuário: nada do assistente entra no que vai para a busca.
assert.ok(!JSON.stringify(continuation).includes('SEGREDO-DO-ASSISTENTE'));
// Mensagem do usuário ainda pendente nunca serve de âncora.
const pending = resolveLocalContinuity([{ role: 'user', text: 'Me explica mitose', pending: true }], 'E onde?');
assert.equal(pending.kind, 'standalone');
assert.equal(pending.reason, 'no-anchor');
// A âncora é limitada em 220 caracteres.
const longAnchor = resolveLocalContinuity([{ role: 'user', text: 'Explique '.padEnd(400, 'x') }, { role: 'user', text: 'E onde?' }], 'E onde?');
assert.equal(longAnchor.kind, 'continuation');
assert.equal(longAnchor.anchor.length, 220);

// ---------------------------------------------------------------------------
// 2) Contrato fechado: toda decisão "standalone" devolve a fala original, sem âncora,
//    com um código de motivo conhecido. Nada é inventado.
// ---------------------------------------------------------------------------
const standaloneCases = [
  { name: 'vazio',               history: [], question: '   ',                                             reason: 'empty' },
  { name: 'longo demais',        history: fotossintese, question: 'Me explica isso ' + 'muito '.repeat(12),  reason: 'too-long' },
  { name: 'não é continuação',   history: fotossintese, question: 'Pesquisa no Google sobre energia solar',  reason: 'not-follow-up' },
  { name: 'pergunta autônoma',   history: fotossintese, question: 'Qual é a capital do Brasil?',             reason: 'self-contained' },
  { name: 'sem âncora',          history: [{ role: 'assistant', text: 'Olá!' }], question: 'E onde?',          reason: 'no-anchor' },
  { name: 'âncora é saudação',   history: [{ role: 'user', text: 'Bom dia' }], question: 'E quando?',          reason: 'anchor-greeting' },
  { name: 'âncora é comando',    history: [{ role: 'user', text: 'Abre o cinema' }], question: 'Me explica isso', reason: 'anchor-command' },
];
for (const item of standaloneCases) {
  const result = resolveLocalContinuity(deepFreeze(item.history), item.question);
  assert.equal(result.kind, 'standalone', item.name);
  assert.equal(result.reason, item.reason, item.name);
  assert.ok(CONTINUITY_REASONS.includes(result.reason), item.name);
  assert.equal(result.query, item.question.trim(), item.name);
  assert.equal(result.original, item.question.trim(), item.name);
  assert.equal(result.anchor, null, item.name);
  assert.deepEqual(Object.keys(result).sort(), ['anchor', 'kind', 'original', 'query', 'reason'], item.name);
}

// ---------------------------------------------------------------------------
// 3) Falso positivo de correção: a MESMA frase de continuação em OUTRO assunto não pode
//    reaproveitar a correção ensinada em fotossíntese.
// ---------------------------------------------------------------------------
const mitose = deepFreeze([
  { role: 'user', text: 'Me explica mitose.' },
  { role: 'user', text: 'Me explica isso de outro jeito' },
]);
const respostaFotossintese = 'A fotossíntese acontece nos cloroplastos: a luz vira açúcar.';
let corrections = rememberCorrection([], {
  question: 'Me explica isso de outro jeito',
  answer: respostaFotossintese,
  speaker: 'Pietro',
  anchor: continuation.anchor,
  createdAt: 100,
});

// Fluxo que o chamador deve seguir: o escopo vem do contrato, não da pergunta crua.
function lookup(history, question, speaker = 'Pietro') {
  const decision = resolveLocalContinuity(history, question);
  return findLearnedCorrection(corrections, question, speaker, { anchor: decision.anchor });
}
assert.equal(lookup(fotossintese, 'Me explica isso de outro jeito')?.answer, respostaFotossintese, 'mesmo assunto reutiliza');
assert.equal(lookup(mitose, 'Me explica isso de outro jeito'), null, 'FALSO POSITIVO: outro assunto não pode reutilizar');
assert.equal(findLearnedCorrection(corrections, 'Me explica isso de outro jeito', 'Pietro'), null, 'sem âncora não reutiliza');
assert.equal(lookup(fotossintese, 'Me explica isso de outro jeito', 'Emilly'), null, 'outro perfil não reutiliza');
// Âncora é normalizada como a pergunta (acento, caixa e pontuação não importam).
assert.ok(findLearnedCorrection(corrections, 'Me explica isso de outro jeito', 'Pietro', { anchor: 'ME EXPLICA FOTOSSINTESE' }));

// Correções de assuntos diferentes coexistem; uma não substitui a outra.
corrections = rememberCorrection(corrections, {
  question: 'Me explica isso de outro jeito',
  answer: 'Mitose gera duas células iguais à célula-mãe.',
  speaker: 'Pietro',
  anchor: 'Me explica mitose.',
  createdAt: 200,
});
assert.equal(corrections.length, 2);
assert.equal(lookup(mitose, 'Me explica isso de outro jeito')?.answer, 'Mitose gera duas células iguais à célula-mãe.');
assert.equal(lookup(fotossintese, 'Me explica isso de outro jeito')?.answer, respostaFotossintese);

// Quase-iguais continuam sem casar (fixa o limiar para qualquer busca por similaridade futura).
assert.equal(findLearnedCorrection(corrections, 'Me explica isso de novo', 'Pietro', { anchor: continuation.anchor }), null);
const fisica = rememberCorrection([], { question: 'Qual é a velocidade média do móvel?', answer: 'Δx/Δt.', speaker: 'Pietro' });
assert.equal(findLearnedCorrection(fisica, 'Qual é a velocidade instantânea do móvel?', 'Pietro'), null);

// Compatibilidade: dados antigos (sem âncora) seguem valendo para perguntas autônomas
// e não vazam para continuações; correção autônoma nova não ganha o campo `anchor`.
const legacy = [{ id: 'legacy', question: 'Qual é a capital do Brasil?', answer: 'Brasília.', speaker: 'Pietro', createdAt: 1, confidence: 1, source: 'explicit-user-correction' }];
assert.equal(findLearnedCorrection(legacy, 'Qual é a capital do Brasil?', 'Pietro')?.answer, 'Brasília.');
assert.equal(findLearnedCorrection(legacy, 'Qual é a capital do Brasil?', 'Pietro', { anchor: 'Me explica mitose.' }), null);
assert.ok(!('anchor' in rememberCorrection([], { question: 'Qual é a capital do Brasil?', answer: 'Brasília.', speaker: 'Pietro' })[0]));

console.log('OK — contrato de continuidade local: continuação resolvida, motivos fechados e correção escopada por assunto (sem falso positivo).');
