import { Readable } from 'node:stream';
import { getSessionFromRequest } from './_lib/session.js';
import { checkSosoRateLimit } from './_lib/soso-rate-limit.js';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'openai/gpt-oss-120b';
const MAX_BODY_BYTES = 8 * 1024;
const MAX_QUESTION_CHARS = 2_000;
const MAX_UPSTREAM_BYTES = 32 * 1024;
const MAX_ANSWER_CHARS = 8_000;
const TIMEOUT_MS = 15_000;
const SYSTEM_MESSAGE = 'Responda em português brasileiro, de forma clara, respeitosa e concisa. Considere apenas a pergunta atual. Não alegue conhecer contexto, histórico ou memórias que não foram fornecidos.';

function jsonResponse(body, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'private, no-store, max-age=0',
      Pragma: 'no-cache',
    },
  });
}

function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    const requestUrl = new URL(request.url);
    const originUrl = new URL(origin);
    const localHttp = requestUrl.protocol === 'http:' &&
      ['localhost', '127.0.0.1', '[::1]'].includes(requestUrl.hostname);
    const protocolAllowed = requestUrl.protocol === 'https:' || localHttp;
    return protocolAllowed && originUrl.origin === origin && originUrl.origin === requestUrl.origin;
  } catch {
    return false;
  }
}

async function readBoundedBytes(stream, maxBytes) {
  if (!stream?.getReader) throw new Error('request body unavailable');
  const reader = stream.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        return { error: 413 };
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock?.();
  }
  return { bytes: Buffer.concat(chunks, size) };
}

async function parseRequestBody(request) {
  const contentLength = request.headers.get('content-length');
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > MAX_BODY_BYTES) {
    return { error: 413 };
  }
  const contentType = request.headers.get('content-type') || '';
  if (!/^application\/json(?:\s*;|\s*$)/i.test(contentType)) return { error: 400 };
  let read;
  try {
    read = await readBoundedBytes(request.body, MAX_BODY_BYTES);
  } catch {
    return { error: 400 };
  }
  if (read.error) return read;
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(read.bytes);
  } catch {
    return { error: 400 };
  }
  try {
    return { value: JSON.parse(text) };
  } catch {
    return { error: 400 };
  }
}

async function readBoundedText(response) {
  const read = await readBoundedBytes(response.body, MAX_UPSTREAM_BYTES);
  if (read.error) throw new Error('upstream response too large');
  return new TextDecoder('utf-8', { fatal: true }).decode(read.bytes);
}

export function createSosoGroqHandler({
  env = process.env,
  rateLimitImpl = checkSosoRateLimit,
  groqFetchImpl = (...args) => globalThis.fetch(...args),
} = {}) {
  return async function sosoGroqHandler(request) {
    const method = String(request.method || '').toUpperCase();
    if (method !== 'POST') return jsonResponse({ error: 'Método não permitido.' }, 405);
    if (!sameOrigin(request)) return jsonResponse({ error: 'Origem inválida.' }, 403);

    const sessionRequest = { headers: { cookie: request.headers.get('cookie') || '' } };
    const sessionClaims = getSessionFromRequest(sessionRequest, env.SESSION_SECRET);
    if (!sessionClaims) {
      return jsonResponse({ error: 'Sessão inválida.' }, 401);
    }
    if (env.GROQ_ENABLED !== 'true') {
      return jsonResponse({ error: 'Integração externa indisponível.' }, 503);
    }
    if (typeof env.GROQ_API_KEY !== 'string' || !env.GROQ_API_KEY.trim()) {
      return jsonResponse({ error: 'Integração externa indisponível.' }, 503);
    }

    const parsed = await parseRequestBody(request);
    if (parsed.error) {
      return jsonResponse({
        error: parsed.error === 413 ? 'Requisição excede o limite permitido.' : 'Requisição inválida.',
      }, parsed.error);
    }
    const body = parsed.value;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return jsonResponse({ error: 'Requisição inválida.' }, 400);
    }
    const keys = Object.keys(body);
    if (keys.some((key) => key !== 'consent' && key !== 'question')) {
      return jsonResponse({ error: 'Requisição inválida.' }, 400);
    }
    if (body.consent !== true) {
      return jsonResponse({ error: 'Consentimento explícito obrigatório.' }, 400);
    }
    if (typeof body.question !== 'string' || !body.question.trim() || body.question.length > MAX_QUESTION_CHARS) {
      return jsonResponse({ error: 'Pergunta inválida ou excede 2.000 caracteres.' }, 400);
    }

    let rateLimit;
    try {
      rateLimit = await rateLimitImpl({ claims: sessionClaims, env });
    } catch {
      return jsonResponse({ error: 'Serviço temporariamente indisponível.' }, 503);
    }
    if (!rateLimit || typeof rateLimit !== 'object' || Array.isArray(rateLimit)) {
      return jsonResponse({ error: 'Serviço temporariamente indisponível.' }, 503);
    }
    if (rateLimit?.status === 'limited') {
      const retryAfterSeconds = rateLimit.retryAfterSeconds;
      const resultKeys = Object.keys(rateLimit);
      if (
        resultKeys.length !== 2 ||
        !resultKeys.includes('status') ||
        !resultKeys.includes('retryAfterSeconds') ||
        !Number.isSafeInteger(retryAfterSeconds) ||
        retryAfterSeconds < 1 ||
        retryAfterSeconds > 60
      ) {
        return jsonResponse({ error: 'Serviço temporariamente indisponível.' }, 503);
      }
      const limitedResponse = jsonResponse({ error: 'Muitas solicitações. Tente novamente em breve.' }, 429);
      limitedResponse.headers.set('Retry-After', String(retryAfterSeconds));
      return limitedResponse;
    }
    if (rateLimit.status !== 'allowed' || Object.keys(rateLimit).length !== 1 || !Object.hasOwn(rateLimit, 'status')) {
      return jsonResponse({ error: 'Serviço temporariamente indisponível.' }, 503);
    }

    let upstream;
    let raw;
    try {
      upstream = await groqFetchImpl(GROQ_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.GROQ_API_KEY}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            { role: 'system', content: SYSTEM_MESSAGE },
            { role: 'user', content: body.question },
          ],
          max_completion_tokens: 512,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!upstream.ok) {
        await upstream.body?.cancel().catch(() => {});
        return jsonResponse({ error: 'Serviço externo indisponível.' }, 503);
      }
      raw = await readBoundedText(upstream);
    } catch {
      return jsonResponse({ error: 'Serviço externo indisponível.' }, 503);
    }

    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return jsonResponse({ error: 'Resposta externa inválida.' }, 502);
    }
    const answer = data?.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim() || answer.length > MAX_ANSWER_CHARS) {
      return jsonResponse({ error: 'Resposta externa inválida.' }, 502);
    }
    return jsonResponse({ answer: answer.trim() });
  };
}

// Vercel Node Functions use the Node req/res contract. Disable automatic body
// parsing so the Web handler below can enforce its raw streaming byte limit.
export const config = { api: { bodyParser: false } };

export function createVercelNodeHandler(options = {}) {
  const handleWebRequest = createSosoGroqHandler(options);

  return async function vercelNodeHandler(req, res) {
    try {
      const forwardedProto = String(req.headers?.['x-forwarded-proto'] || '')
        .split(',')[0].trim().toLowerCase();
      const protocol = forwardedProto === 'http' ? 'http' : 'https';
      const host = String(req.headers?.host || 'localhost');
      const url = new URL(req.url || '/', `${protocol}://${host}`);
      const method = String(req.method || 'GET').toUpperCase();
      const headers = new Headers();
      for (const [name, value] of Object.entries(req.headers || {})) {
        if (value === undefined) continue;
        if (Array.isArray(value)) {
          for (const item of value) headers.append(name, String(item));
        } else {
          headers.set(name, String(value));
        }
      }

      const init = { method, headers };
      if (method !== 'GET' && method !== 'HEAD') {
        init.body = Readable.toWeb(req);
        init.duplex = 'half';
      }

      const response = await handleWebRequest(new Request(url, init));
      res.statusCode = response.status;
      response.headers.forEach((value, name) => res.setHeader(name, value));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch {
      if (res.headersSent) return res.end();
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'private, no-store, max-age=0');
      res.setHeader('Pragma', 'no-cache');
      res.end(JSON.stringify({ error: 'Serviço temporariamente indisponível.' }));
    }
  };
}

export default createVercelNodeHandler();
