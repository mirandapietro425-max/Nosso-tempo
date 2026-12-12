/*
 * Aprendizado textual explícito do Soso.
 * Reutiliza somente correções para a mesma pergunta normalizada e o mesmo perfil.
 * Não tenta inferir equivalência semântica: é deliberadamente conservador.
 *
 * Âncora de continuidade (opcional): uma continuação como "Me explica isso" só faz sentido dentro
 * do assunto anterior. Quando a pergunta é uma continuação, a correção é guardada e buscada
 * junto com a âncora (a pergunta anterior). Assim, a correção ensinada para "Me explica isso"
 * em fotossíntese não é reaproveitada em "Me explica isso" sobre outro tema.
 * Correções antigas, sem âncora, continuam valendo só para perguntas sem âncora.
 */
export const MAX_LEARNED_CORRECTIONS = 100;
const ANCHOR_MAX = 220;

export function normalizeCorrectionQuestion(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeAnchor(value) {
  return normalizeCorrectionQuestion(String(value ?? '').slice(0, ANCHOR_MAX));
}

export function findLearnedCorrection(corrections, question, speaker, options = {}) {
  const normalized = normalizeCorrectionQuestion(question);
  if (!normalized || !Array.isArray(corrections)) return null;
  const wantedAnchor = normalizeAnchor(options?.anchor);
  for (let index = corrections.length - 1; index >= 0; index--) {
    const item = corrections[index];
    if (!item || item.speaker !== speaker) continue;
    if (normalizeCorrectionQuestion(item.question) !== normalized) continue;
    if (normalizeAnchor(item.anchor) !== wantedAnchor) continue;
    const answer = String(item.answer ?? '').trim();
    if (answer.length >= 3 && answer.length <= 1000) return item;
  }
  return null;
}

export function rememberCorrection(corrections, { question, answer, speaker, anchor, createdAt = Date.now() } = {}) {
  const cleanAnchor = String(anchor ?? '').trim().slice(0, ANCHOR_MAX);
  const cleanQuestion = String(question ?? '').trim().slice(0, 500);
  const cleanAnswer = String(answer ?? '').trim().slice(0, 1000);
  if (cleanQuestion.length < 8 || cleanAnswer.length < 3) return Array.isArray(corrections) ? corrections : [];
  if (!['Pietro', 'Emilly', 'Pietro e Emilly'].includes(speaker)) return Array.isArray(corrections) ? corrections : [];
  const normalized = normalizeCorrectionQuestion(cleanQuestion);
  if (!normalized) return Array.isArray(corrections) ? corrections : [];
  const previous = Array.isArray(corrections) ? corrections : [];
  const retained = previous.filter(item =>
    !(item?.speaker === speaker && normalizeCorrectionQuestion(item.question) === normalized
      && normalizeAnchor(item.anchor) === normalizeAnchor(cleanAnchor))
  );
  retained.push({
    id: 'correction-' + (Number(createdAt) || Date.now()) + '-' + Math.random().toString(36).slice(2, 8),
    question: cleanQuestion,
    ...(cleanAnchor ? { anchor: cleanAnchor } : {}),
    answer: cleanAnswer,
    speaker,
    createdAt: Number(createdAt) || Date.now(),
    confidence: 1,
    source: 'explicit-user-correction',
  });
  return retained.slice(-MAX_LEARNED_CORRECTIONS);
}
