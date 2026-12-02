import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CONTINUITY_TTL_MS } from '../js/companion/conversation-context.js';
import {
  findLocalStudyBoard,
  getRecentStudyFollowUpContext,
  hasUsableStudyQuiz,
  resolveLocalStudyFollowUp,
} from '../js/companion/study-local.js';

const now = Date.UTC(2026, 10, 29, 3, 0, 0);
const deepFreeze = value => {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
};

const quiz = deepFreeze({
  prompt: 'Qual fase produz duas células-filhas na mitose?',
  options: ['Prófase', 'Anáfase', 'Telófase'],
  answer: 2,
  explanation: 'Na telófase, formam-se os núcleos das células-filhas.',
});
const boards = deepFreeze([
  {
    id: 'study-mitosis',
    title: 'Mitose',
    question: 'Me explica mitose',
    summary: 'Resumo já salvo da mitose.',
    example: 'Exemplo já salvo da mitose.',
    detail: 'Detalhe já salvo da mitose.',
    diagram: { type: 'flow' },
    quiz,
    createdAt: now - 60_000,
  },
  {
    id: 'study-geography',
    title: 'Geografia',
    question: 'Me explica geografia',
    summary: 'Resumo local de geografia, sem questão salva.',
    createdAt: now - 30_000,
  },
]);
const snapshot = structuredClone(boards);

assert.equal(hasUsableStudyQuiz(quiz), true);
assert.equal(hasUsableStudyQuiz({ prompt: 'Incompleta', options: ['A', 'B'], answer: 3 }), false);
assert.equal(findLocalStudyBoard(boards, { topic: 'geografia', requireQuiz: true }), null);
assert.equal(findLocalStudyBoard(boards, { topic: 'mitose', requireQuiz: true })?.id, 'study-mitosis');
assert.equal(findLocalStudyBoard(boards, { studyBoardId: 'study-mitosis' })?.id, 'study-mitosis');

const repeated = resolveLocalStudyFollowUp(boards, { intent: 'repeat', studyBoardId: 'study-mitosis' });
assert.equal(repeated.kind, 'reuse-content');
assert.equal(repeated.reply, 'Resumo já salvo da mitose.');
assert.equal(repeated.studyBoardId, 'study-mitosis');

const simplified = resolveLocalStudyFollowUp(boards, { intent: 'simplify', studyBoardId: 'study-mitosis' });
assert.match(simplified.reply, /^Vamos por partes\./);
assert.match(simplified.reply, /Exemplo já guardado na ficha “Mitose”:/);
assert.match(simplified.reply, /Exemplo já salvo da mitose\./);
assert.equal(simplified.studyBoardId, 'study-mitosis');

const reusedQuiz = resolveLocalStudyFollowUp(boards, { intent: 'practice', topic: 'mitose' });
assert.equal(reusedQuiz.kind, 'reuse-quiz');
assert.equal(reusedQuiz.board.id, 'study-mitosis');
assert.equal(reusedQuiz.studyBoardId, 'study-mitosis');

const missingQuiz = resolveLocalStudyFollowUp(boards, { intent: 'practice', topic: 'geografia' });
assert.equal(missingQuiz.kind, 'missing-question');
assert.equal(missingQuiz.studyBoardId, 'study-geography');
assert.match(missingQuiz.reply, /Não vou inventar perguntas nem buscar na rede/);
const noBoard = resolveLocalStudyFollowUp([], { intent: 'practice', topic: 'geografia' });
assert.equal(noBoard.kind, 'missing-question');
assert.equal(noBoard.studyBoardId, '');

const chain = [
  { role: 'user', text: 'Me explica mitose', time: now - 4 * 60_000 },
  { role: 'assistant', text: 'Resumo da ficha', studyBoardId: 'study-mitosis', time: now - 3 * 60_000 },
  { role: 'user', text: 'Explica mais simples', time: now - 2 * 60_000 },
  { role: 'assistant', text: 'Exemplo da ficha', studyBoardId: 'study-mitosis', time: now - 60_000 },
  { role: 'user', text: 'Repete', time: now },
];
const context = getRecentStudyFollowUpContext(chain, 'Repete', { now });
assert.equal(context?.boardId, 'study-mitosis');
assert.equal(context?.anchor, 'Me explica mitose');

const expiredChain = chain.map(message => ({ ...message }));
expiredChain[0].time = now - CONTINUITY_TTL_MS - 1;
assert.equal(getRecentStudyFollowUpContext(expiredChain, 'Repete', { now }), null);
const missingTimestampChain = chain.map(message => ({ ...message }));
delete missingTimestampChain[0].time;
assert.equal(getRecentStudyFollowUpContext(missingTimestampChain, 'Repete', { now }), null);
assert.deepEqual(boards, snapshot, 'reutilizar a ficha não pode mutar boards, quiz ou timer');

const companion = await readFile(new URL('../js/companion/companion.js', import.meta.url), 'utf8');
const practiceBranch = companion.match(/if \(practiceRequest\) \{([\s\S]*?)\n\s*\} else \{/);
assert.ok(practiceBranch, 'o fluxo de quiz local deve ficar separado do fluxo de explicações');
assert.match(practiceBranch[1], /resolveLocalStudyFollowUp/);
assert.doesNotMatch(practiceBranch[1], /\b(?:searchRadarPracticeQuestion|searchRadarKnowledge|fetch|googleSearchQuery)\b/);
assert.doesNotMatch(practiceBranch[1], /Math\.random|Date\.now|state\.studyBoards\s*=/);
assert.doesNotMatch(companion, /\bsearchRadarPracticeQuestion\b/);
assert.match(companion, /studyBoardId:\s*board\.id/);

console.log('OK — Estudos reaproveita fichas/quizzes locais, respeita TTL e não busca nem fabrica questões.');
