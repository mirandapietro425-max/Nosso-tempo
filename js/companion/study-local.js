import { CONTINUITY_TTL_MS, resolveLocalContinuity } from './conversation-context.js';
import { normalizeStudyText } from './study-intent.js';

const FUTURE_CLOCK_SKEW_MS = 5 * 60 * 1000;
const GENERIC_TOPICS = new Set(['isso', 'algo', 'assunto', 'tema', 'conteudo', 'materia']);

function messageTime(message) {
  return Number(message?.time ?? message?.ts ?? message?.createdAt);
}

function isRecentMessage(message, now, ttlMs) {
  const timestamp = messageTime(message);
  const age = now - timestamp;
  return Number.isFinite(timestamp) && timestamp > 0
    && age <= ttlMs && age >= -FUTURE_CLOCK_SKEW_MS;
}

export function getRecentStudyFollowUpContext(messages, question, { now = Date.now(), ttlMs = CONTINUITY_TTL_MS } = {}) {
  const turns = Array.isArray(messages) ? messages : [];
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  const ttl = Math.max(0, Number(ttlMs) || 0);
  const current = turns.at(-1);
  if (!Number.isFinite(nowMs) || current?.role !== 'user'
      || normalizeStudyText(current.text) !== normalizeStudyText(question)) return null;

  const continuity = resolveLocalContinuity(turns, question, { now: nowMs, ttlMs: ttl });
  if (continuity.kind !== 'continuation' || !continuity.anchor) return null;

  const previousTurns = turns.slice(0, -1);
  const assistant = [...previousTurns].reverse().find(message => message?.role === 'assistant' && !message.welcome && !message.pending);
  const boardId = String(assistant?.studyBoardId || '').trim();
  if (!boardId || !isRecentMessage(assistant, nowMs, ttl)) return null;

  const normalizedAnchor = normalizeStudyText(continuity.anchor);
  const anchorMessage = [...previousTurns].reverse().find(message => message?.role === 'user'
    && !message.pending && normalizeStudyText(message.text).startsWith(normalizedAnchor));
  if (!anchorMessage || !isRecentMessage(anchorMessage, nowMs, ttl)) return null;

  return { boardId, anchor: continuity.anchor };
}

export function hasUsableStudyQuiz(quiz) {
  return Boolean(quiz && typeof quiz.prompt === 'string' && quiz.prompt.trim()
    && Array.isArray(quiz.options) && quiz.options.length >= 2 && quiz.options.length <= 5
    && quiz.options.every(option => typeof option === 'string' && option.trim())
    && Number.isInteger(quiz.answer) && quiz.answer >= 0 && quiz.answer < quiz.options.length);
}

function boardTopicValues(board) {
  return [board?.title, board?.question, board?.relatedTopics, board?.topicIds]
    .flatMap(value => Array.isArray(value) ? value : [value])
    .filter(value => typeof value === 'string' && value.trim());
}

function boardMatchesTopic(board, topic) {
  const normalizedTopic = normalizeStudyText(topic);
  if (normalizedTopic.length < 3 || GENERIC_TOPICS.has(normalizedTopic)) return false;
  const needle = ` ${normalizedTopic} `;
  return boardTopicValues(board).some(value => ` ${normalizeStudyText(value)} `.includes(needle));
}

export function findLocalStudyBoard(boards, { studyBoardId = '', topic = '', requireQuiz = false } = {}) {
  const list = Array.isArray(boards) ? boards : [];
  const suitable = board => Boolean(board && (!requireQuiz || hasUsableStudyQuiz(board.quiz)));
  const id = String(studyBoardId || '').trim();
  if (id) {
    const exact = list.find(board => String(board?.id || '') === id);
    if (suitable(exact)) return exact;
  }

  if (!String(topic || '').trim()) return null;
  const matches = list.filter(board => boardMatchesTopic(board, topic))
    .sort((a, b) => Number(b?.createdAt || 0) - Number(a?.createdAt || 0));
  return matches.find(suitable) || null;
}

function missingQuestionReply(topic) {
  const subject = String(topic || '').trim();
  const subjectText = subject ? ` para “${subject}”` : ' para essa ficha';
  return `Não há uma questão estruturada guardada neste aparelho${subjectText}. Não vou inventar perguntas nem buscar na rede. Se quiser, envie uma questão completa com alternativas e gabarito; por enquanto, só posso reaproveitar uma questão já registrada no Mural de Estudos.`;
}

function boardTitle(board) {
  return String(board?.title || 'esta ficha').trim();
}

export function resolveLocalStudyFollowUp(boards, { intent, studyBoardId = '', topic = '' } = {}) {
  const practice = intent === 'practice';
  const board = findLocalStudyBoard(boards, { studyBoardId, topic, requireQuiz: practice });
  const fallbackBoard = practice && !board
    ? findLocalStudyBoard(boards, { studyBoardId, topic })
    : board;

  if (practice) {
    if (!board) {
      return {
        kind: 'missing-question',
        board: fallbackBoard,
        studyBoardId: String(fallbackBoard?.id || ''),
        reply: missingQuestionReply(topic),
      };
    }
    return {
      kind: 'reuse-quiz',
      board,
      studyBoardId: String(board.id || ''),
      reply: `A questão já guardada na ficha “${boardTitle(board)}” está no Mural de Estudos. Não vou criar outra nem buscar na rede. ✍️`,
    };
  }

  if (!board) {
    return {
      kind: 'missing-board',
      board: null,
      studyBoardId: '',
      reply: 'Não localizei a ficha que você quer retomar. Diga o assunto ou escolha uma ficha no Mural de Estudos.',
    };
  }

  const title = boardTitle(board);
  const summary = String(board.summary || '').trim();
  const detail = String(board.detail || '').trim();
  const example = String(board.example || '').trim();
  let reply = '';
  let kind = 'reuse-content';

  if (intent === 'repeat') reply = summary || detail || example;
  else if (intent === 'simplify') {
    if (example) reply = `Exemplo já guardado na ficha “${title}”: ${example}`;
    else if (summary) reply = `Não há uma versão simplificada guardada. O resumo existente na ficha “${title}” é: ${summary}`;
  } else if (intent === 'example') {
    if (example) reply = `Exemplo já guardado na ficha “${title}”: ${example}`;
  } else if (intent === 'summary') reply = summary;
  else if (intent === 'diagram') {
    if (board.diagram) reply = `O esquema já guardado está na ficha “${title}” do Mural de Estudos.`;
  } else if (intent === 'explain') reply = detail || summary;
  else reply = summary || detail || example;

  if (!reply) {
    kind = 'missing-content';
    reply = `A ficha “${title}” não tem esse conteúdo guardado. Não vou inventar uma continuação; envie um trecho para eu usar como referência.`;
  }

  return { kind, board, studyBoardId: String(board.id || ''), reply };
}
