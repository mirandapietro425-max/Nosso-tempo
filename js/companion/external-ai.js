const MAX_QUESTION_CHARS = 2_000;
const MAX_ANSWER_CHARS = 8_000;
const DEFAULT_MAX_RESPONSE_BYTES = 32 * 1024;
const DEFAULT_TIMEOUT_MS = 15_000;
const JSON_CONTENT_TYPE = /^application\/json(?:\s*;|\s*$)/i;

function unavailable() {
  return { kind: 'unavailable' };
}

async function readBoundedText(response, maxBytes) {
  const declaredLength = response.headers.get('content-length');
  if (/^\d+$/.test(declaredLength || '') && Number(declaredLength) > maxBytes) {
    await response.body?.cancel().catch(() => {});
    throw new Error('response too large');
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error('response body unavailable');

  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error('response too large');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock?.();
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

function parseAnswer(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const keys = Object.keys(value);
  if (keys.length !== 1 || keys[0] !== 'answer') return null;
  if (typeof value.answer !== 'string') return null;
  const answer = value.answer.trim();
  if (!answer || answer.length > MAX_ANSWER_CHARS) return null;
  return answer;
}

/**
 * Creates an optional, isolated transport for the Soso Groq route.
 * The adapter is disabled unless the caller explicitly opts in. Returned text
 * is inert data; rendering or executing it as HTML/actions is deliberately out
 * of scope.
 */
export function createExternalAI({
  enabled = false,
  endpoint = '/api/soso-groq',
  fetchImpl = (...args) => globalThis.fetch(...args),
  requestConsent,
  timeoutSignalFactory = (milliseconds) => AbortSignal.timeout(milliseconds),
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES,
} = {}) {
  return Object.freeze({
    async ask(question) {
      if (enabled !== true) return unavailable();
      if (typeof question !== 'string' || !question.trim() || question.length > MAX_QUESTION_CHARS) {
        return unavailable();
      }
      if (typeof requestConsent !== 'function') return { kind: 'declined' };

      let consent;
      try {
        consent = await requestConsent();
      } catch {
        return { kind: 'declined' };
      }
      if (consent !== true) return { kind: 'declined' };

      const normalizedQuestion = question.trim();
      let response;
      try {
        response = await fetchImpl(endpoint, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ consent: true, question: normalizedQuestion }),
          signal: timeoutSignalFactory(timeoutMs),
        });
        if (!response?.ok) {
          await response?.body?.cancel().catch(() => {});
          return unavailable();
        }
        const contentType = response.headers?.get('content-type') || '';
        if (!JSON_CONTENT_TYPE.test(contentType)) {
          await response.body?.cancel().catch(() => {});
          return unavailable();
        }
        const raw = await readBoundedText(response, maxResponseBytes);
        const answer = parseAnswer(JSON.parse(raw));
        return answer === null ? unavailable() : { kind: 'answer', answer };
      } catch {
        return unavailable();
      }
    },
  });
}
