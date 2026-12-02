const MAX_TYPED_QUESTION_CHARS = 500;
const PRIVATE_CONTENT_PATTERNS = Object.freeze([
  /\b(?:pietro|emilly)\b/i,
  /\b(?:casal|namor\w*|relacionament\w*|marido|esposa|parceir\w*|namorad\w*|relationship|girlfriend|boyfriend|wife|husband|partner|couple)\b/i,
  /\b(?:minha|meu|minhas|meus|nossa|nosso|nossas|nossos|my|mine|our|ours)\b/i,
  /\b(?:mem[oó]rias?|lembran[cç]as?|hist[oó]ria|conversas?|mensagens?|segredo|guardad\w*|registrad\w*|salv\w*|fotos?|[aá]udio|memories|story|stories|chats?|saved|recorded|photos?|audio)\b/i,
]);

/**
 * Conservative UI gate: external answers are only offered for short, typed,
 * non-study questions with no common signals of personal/couple content.
 */
export function canOfferExternalQuestion(question, { fromVoice = false, studyRequest = false } = {}) {
  if (fromVoice || studyRequest || typeof question !== 'string') return false;
  const trimmed = question.trim();
  if (!trimmed || trimmed.length > MAX_TYPED_QUESTION_CHARS) return false;
  return !PRIVATE_CONTENT_PATTERNS.some(pattern => pattern.test(trimmed));
}
