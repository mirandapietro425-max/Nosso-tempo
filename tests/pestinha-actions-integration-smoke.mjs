import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getRecentStudyFollowUpContext, resolveLocalStudyFollowUp } from '../js/companion/study-local.js';

const source = readFileSync(new URL('../js/companion/companion.js', import.meta.url), 'utf8');
const studyLocal = readFileSync(new URL('../js/companion/study-local.js', import.meta.url), 'utf8');
const loveCity = readFileSync(new URL('../js/love-city-core.js', import.meta.url), 'utf8');
assert.ok(source.includes("import { classifyBehavior, getBehaviorModelStats } from './behavior-model.js'"));
assert.ok(source.includes("import { classifySiteAction, getSiteActionTargets } from './site-actions.js'"));
assert.ok(source.includes("import { classifyStudyIntent, classifyStudyFollowUp, extractStudyTopic, getStudyIntentStats } from './study-intent.js'"));
assert.ok(source.includes("import { getRecentStudyFollowUpContext, resolveLocalStudyFollowUp } from './study-local.js'"));
assert.ok(source.includes("import { searchRadarKnowledge, getRadarKnowledgeStats } from './radar-knowledge.js'"));
assert.ok(source.includes('searchRadarKnowledge(studyQuestion, state.learnedTopics)'));
assert.ok(source.includes('createStudyQuizElement(board, compact)'));
assert.ok(source.includes("button.dataset.action = 'study-quiz-answer'"));

const practiceBranchMatch = source.match(/if \(practiceRequest\) \{([\s\S]*?)\n\s*\} else \{/);
assert.ok(practiceBranchMatch, 'pedidos de quiz devem ter um ramo local próprio');
const practiceCode = practiceBranchMatch[1].replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
assert.match(practiceCode, /resolveLocalStudyFollowUp\(state\.studyBoards/);
assert.doesNotMatch(
  practiceCode,
  /\b(?:searchRadarKnowledge|searchRadarPracticeQuestion|fetch)\b|googleSearchQuery|new URL\s*\(\s*['"]https:\/\/www\.google\.com/,
  'quizzes locais não podem consultar Radar, fetch ou Google',
);

const followUpStart = source.indexOf('const studyFollowUp = classifyStudyFollowUp(question);');
const siteActionStart = source.indexOf('const siteAction = studyIntent.isStudyRequest ? null : classifySiteAction(question);', followUpStart);
assert.ok(followUpStart >= 0 && siteActionStart > followUpStart, 'follow-ups de estudo devem ser roteados antes das ações do site');
const followUpFlow = source.slice(followUpStart, siteActionStart);
assert.match(followUpFlow, /getRecentStudyFollowUpContext\(chatMessages,\s*question\)/);
assert.match(followUpFlow, /studyBoardId:\s*context\.boardId/);
assert.match(followUpFlow, /studyBoardId:\s*reuse\.studyBoardId/);

const fixedNow = Date.parse('2026-11-29T12:00:00.000Z');
const studyBoardId = 'study-local-reuse-42';
const followUpMessages = [
  { role: 'user', text: 'Me explica fotossíntese', time: fixedNow - 2_000 },
  { role: 'assistant', text: 'A ficha local de fotossíntese está pronta.', time: fixedNow - 1_000, studyBoardId },
  { role: 'user', text: 'faz um quiz disso', time: fixedNow },
];
const context = getRecentStudyFollowUpContext(followUpMessages, 'faz um quiz disso', { now: fixedNow });
assert.deepEqual(context, { boardId: studyBoardId, anchor: 'Me explica fotossíntese' });
const reusedQuiz = resolveLocalStudyFollowUp([{
  id: studyBoardId,
  title: 'Biologia — Fotossíntese',
  quiz: { prompt: 'Qual é a fonte de energia?', options: ['Luz solar', 'Som'], answer: 0 },
}], { intent: 'practice', studyBoardId: context.boardId, topic: 'fotossíntese' });
assert.equal(reusedQuiz.kind, 'reuse-quiz');
assert.equal(reusedQuiz.studyBoardId, studyBoardId, 'o follow-up deve reutilizar o mesmo studyBoardId');

const quizAnswerStart = source.indexOf("if (action === 'study-quiz-answer') {");
const quizSearchStart = source.indexOf("if (action === 'study-search') {", quizAnswerStart);
assert.ok(quizAnswerStart >= 0 && quizSearchStart > quizAnswerStart, 'handler da alternativa do quiz deve existir');
const quizAnswerFlow = source.slice(quizAnswerStart, quizSearchStart);
assert.match(quizAnswerFlow, /questionSignals: board\.questionSignals \|\| \[\]/);
assert.match(quizAnswerFlow, /studyId: board\.id,\s*studyBoardId: board\.id/);
assert.ok(source.includes("if (message.role === 'assistant' && !message.welcome && !message.pending && message.questionSignals)"));

assert.ok(source.includes("studyIntent.intent === 'practice'"));
assert.ok(source.includes("action === 'study-quiz-answer'"));
assert.ok(source.includes('sourceUrl: sanitizeStudySourceUrl(value.sourceUrl)'));
assert.ok(source.includes("button.dataset.action = 'study-related'"));
assert.ok(source.includes("sourceLink.textContent = 'Abrir fonte original ↗'"));
assert.ok(source.includes('getRadarKnowledgeStats()'));
assert.ok(source.includes('getStudyMaterial(studyQuestion, reply)'));
assert.ok(source.includes('state.studyBoards = [...state.studyBoards, board].slice(-MAX_STUDY_BOARDS)'));
assert.ok(source.includes('function renderStudyBoards()'));
assert.ok(source.includes('function createStudyCardElement(board, compact = false)'));
assert.ok(source.includes('function handleStudyBoardAction(button)'));
assert.ok(source.includes("data-companion-view=\"estudos\""));
assert.ok(source.includes("data-companion-tab=\"estudos\""));
assert.ok(source.includes('brain.reward(board.questionSignals, helpful ? 0.7 : -0.45)'));
assert.ok(source.includes("studyBoards: state.studyBoards.slice(-MAX_STUDY_BOARDS)"));
assert.ok(source.includes('const behavior = classifyBehavior(question)'));
assert.ok(source.includes('const siteAction = studyIntent.isStudyRequest ? null : classifySiteAction(question)'));
assert.ok(source.includes('function performSiteAction(action)'));
assert.ok(source.includes('scrollIntoView'));
assert.ok(source.includes('save_previous_message'));
assert.ok(source.includes("new URL('https://www.google.com/search')"));
assert.ok(source.includes("searchUrl.searchParams.set('q', message.googleSearchQuery.slice(0, 200))"));
assert.ok(source.includes("searchLink.target = '_blank'"));
assert.ok(source.includes("searchLink.rel = 'noopener noreferrer'"));
assert.ok(source.includes('google_search_blocked'));
assert.ok(source.includes('window.history.replaceState'));
assert.ok(source.includes('new URL(window.location.href)'));
assert.ok(source.includes("const section = document.getElementById('sec-dueto')"), 'o atalho legado da Soso deve abrir o Cinema em Dupla atual');
assert.ok(!source.includes('window._cinemaSwitchTab(action.tab)'), 'a navegação atual não deve depender do player de catálogo removido');
assert.ok(source.includes('window._homeTab(action.tab)'));
assert.match(loveCity, /cinema:\s*\{[^}]*sectionId:\s*'sec-dueto'/, 'o distrito Cinema da Cidade deve apontar para a seção atual');
assert.ok(source.includes('getBehaviorModelStats()'));
assert.ok(source.includes('getSiteActionTargets().length'));
assert.ok(source.includes('nt-companion-behavior-info'));
assert.ok(source.includes('nt-companion-action-info'));
assert.ok(studyLocal.includes('const exact = list.find(board => String(board?.id || \'\') === id)'));
console.log('OK — classificador comportamental, ações preservadas e Estudos locais com quiz, continuidade e feedback integrados.');
