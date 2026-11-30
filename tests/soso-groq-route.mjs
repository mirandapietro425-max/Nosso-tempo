import assert from 'node:assert/strict';
import { signSession } from '../api/_lib/session.js';
import { createSosoGroqHandler } from '../api/soso-groq.js';

const sessionSecret = 'test-only-session-secret'.padEnd(40, 'x');
const apiKey = 'test-only-groq-key-never-real';
const token = signSession({ sub: 'pietro', exp: Date.now() + 60_000 }, sessionSecret);
const baseEnv = { SESSION_SECRET: sessionSecret, GROQ_ENABLED: 'true', GROQ_API_KEY: apiKey };
const defaultBody = { consent: true, question: 'Como posso organizar meu dia?' };
const allowRateLimit = async () => ({ status: 'allowed' });

function request(options = {}) {
  const method = options.method || 'POST';
  const url = options.url || 'https://example.test/api/soso-groq';
  const origin = Object.hasOwn(options, 'origin') ? options.origin : 'https://example.test';
  const cookie = Object.hasOwn(options, 'cookie') ? options.cookie : `nosso_tempo_session=${token}`;
  const body = Object.hasOwn(options, 'body') ? options.body : defaultBody;
  const headers = new Headers();
  if (origin) headers.set('origin', origin);
  if (cookie) headers.set('cookie', cookie);
  if (method !== 'GET' && method !== 'HEAD' && body !== null && body !== undefined) {
    headers.set('content-type', 'application/json');
    const raw = typeof body === 'string' ? body : JSON.stringify(body);
    return new Request(url, { method, headers, body: raw });
  }
  return new Request(url, { method, headers });
}

async function invoke(req, options = {}) {
  const handler = createSosoGroqHandler({
    env: { ...baseEnv, ...options.env },
    rateLimitImpl: Object.hasOwn(options, 'rateLimitImpl') ? options.rateLimitImpl : allowRateLimit,
    groqFetchImpl: options.groqFetchImpl,
  });
  const response = await handler(req);
  assert.match(response.headers.get('Cache-Control'), /private, no-store/);
  assert.equal(response.headers.get('Pragma'), 'no-cache');
  return { response, body: await response.json() };
}

let providerCalls = 0;
const neverCallProvider = async () => {
  providerCalls += 1;
  throw new Error('provider must not be called');
};

let limiterCalls = 0;
const countingLimiter = async () => {
  limiterCalls += 1;
  return { status: 'allowed' };
};
for (const [label, req, expectedStatus] of [
  ['missing session', request({ cookie: '' }), 401],
  ['wrong host', request({ origin: 'https://attacker.test' }), 403],
  ['wrong protocol', request({ origin: 'http://example.test' }), 403],
  ['non-canonical origin', request({ origin: 'https://example.test/' }), 403],
  ['missing origin', request({ origin: '' }), 403],
  ['no consent', request({ body: { question: 'Oi' } }), 400],
  ['unapproved history field', request({ body: { consent: true, question: 'Oi', history: ['private'] } }), 400],
  ['memory field', request({ body: { consent: true, question: 'Oi', memories: ['private'] } }), 400],
  ['photo field', request({ body: { consent: true, question: 'Oi', photo: 'private' } }), 400],
  ['audio field', request({ body: { consent: true, question: 'Oi', audio: 'private' } }), 400],
  ['oversized streamed request body', request({ body: `${JSON.stringify(defaultBody)}${' '.repeat(8192)}` }), 413],
  ['oversized question', request({ body: { consent: true, question: 'x'.repeat(2001) } }), 400],
  ['malformed JSON', request({ body: '{malformed' }), 400],
  ['non-JSON request', new Request('https://example.test/api/soso-groq', {
    method: 'POST',
    headers: { origin: 'https://example.test', cookie: `nosso_tempo_session=${token}`, 'content-type': 'text/plain' },
    body: 'not json',
  }), 400],
  ['wrong method', request({ method: 'GET' }), 405],
]) {
  const result = await invoke(req, {
    groqFetchImpl: neverCallProvider,
    rateLimitImpl: countingLimiter,
  });
  assert.equal(result.response.status, expectedStatus, label);
}
assert.equal(providerCalls, 0, 'rejected requests must not call the provider');
assert.equal(limiterCalls, 0, 'requests rejected before complete validation must not consume quota');

const disabled = await invoke(request(), {
  env: { GROQ_ENABLED: 'false' },
  groqFetchImpl: neverCallProvider,
});
assert.equal(disabled.response.status, 503, 'feature flag must be opt-in');
assert.equal(providerCalls, 0);

const unconfiguredLimiter = await invoke(request(), {
  rateLimitImpl: undefined,
  groqFetchImpl: neverCallProvider,
});
assert.equal(unconfiguredLimiter.response.status, 503, 'missing Upstash configuration must fail closed');
assert.deepEqual(unconfiguredLimiter.body, { error: 'Serviço temporariamente indisponível.' });
assert.equal(providerCalls, 0);

let blockedProviderCalls = 0;
const neverCallBlockedProvider = async () => {
  blockedProviderCalls += 1;
  throw new Error('blocked request must not call Groq');
};
const limited = await invoke(request(), {
  rateLimitImpl: async ({ claims }) => {
    assert.equal(claims.sub, 'pietro');
    return { status: 'limited', retryAfterSeconds: 17 };
  },
  groqFetchImpl: neverCallBlockedProvider,
});
assert.equal(limited.response.status, 429);
assert.equal(limited.response.headers.get('Retry-After'), '17');
assert.deepEqual(limited.body, { error: 'Muitas solicitações. Tente novamente em breve.' });
assert.equal(blockedProviderCalls, 0);

for (const [label, rateLimitImpl] of [
  ['limiter indisponível', async () => ({ status: 'unavailable' })],
  ['resultado inesperado', async () => ({ status: 'allowed', retryAfterSeconds: 900 })],
  ['Retry-After inválido', async () => ({ status: 'limited', retryAfterSeconds: 61 })],
  ['exceção', async () => { throw new Error('sensitive limiter detail'); }],
]) {
  const failed = await invoke(request(), {
    rateLimitImpl,
    groqFetchImpl: neverCallBlockedProvider,
  });
  assert.equal(failed.response.status, 503, label);
  assert.deepEqual(failed.body, { error: 'Serviço temporariamente indisponível.' }, label);
}
assert.equal(blockedProviderCalls, 0, 'limiter failures must never fall through to Groq');

let capturedUrl;
let capturedOptions;
const goodFetch = async (url, options) => {
  providerCalls += 1;
  capturedUrl = url;
  capturedOptions = options;
  return new Response(JSON.stringify({ choices: [{ message: { content: '  Uma resposta útil.  ' } }] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
let receivedClaims;
const accepted = await invoke(request(), {
  rateLimitImpl: async ({ claims }) => {
    receivedClaims = claims;
    return { status: 'allowed' };
  },
  groqFetchImpl: goodFetch,
});
assert.equal(accepted.response.status, 200);
assert.equal(receivedClaims.sub, 'pietro');
assert.deepEqual(accepted.body, { answer: 'Uma resposta útil.' });
assert.equal(capturedUrl, 'https://api.groq.com/openai/v1/chat/completions');
assert.equal(capturedOptions.method, 'POST');
assert.equal(capturedOptions.headers.Authorization, `Bearer ${apiKey}`);
assert.equal(capturedOptions.signal.aborted, false);
const sentPayload = JSON.parse(capturedOptions.body);
assert.equal(sentPayload.model, 'openai/gpt-oss-120b');
assert.equal(sentPayload.max_completion_tokens, 512);
assert.equal(sentPayload.messages.length, 2);
assert.equal(sentPayload.messages[1].role, 'user');
assert.equal(sentPayload.messages[1].content, 'Como posso organizar meu dia?');
assert.ok(!('history' in sentPayload) && !('memories' in sentPayload) && !('photo' in sentPayload) && !('audio' in sentPayload));
assert.ok(!JSON.stringify(accepted.body).includes(apiKey), 'API key must never be returned to the browser');

for (const upstreamResponse of [
  new Response('sensitive upstream detail', { status: 429 }),
  new Response('sensitive upstream detail', { status: 500 }),
]) {
  const failed = await invoke(request(), { groqFetchImpl: async () => upstreamResponse });
  assert.equal(failed.response.status, 503);
  assert.deepEqual(failed.body, { error: 'Serviço externo indisponível.' });
  assert.ok(!JSON.stringify(failed.body).includes('sensitive upstream detail'));
}

const malformed = await invoke(request(), { groqFetchImpl: async () => new Response('not json', { status: 200 }) });
assert.equal(malformed.response.status, 502);
assert.deepEqual(malformed.body, { error: 'Resposta externa inválida.' });

const oversizedUpstream = await invoke(request(), {
  groqFetchImpl: async () => new Response('x'.repeat(32 * 1024 + 1), { status: 200 }),
});
assert.equal(oversizedUpstream.response.status, 503);
assert.deepEqual(oversizedUpstream.body, { error: 'Serviço externo indisponível.' });

const timedOut = await invoke(request(), {
  groqFetchImpl: async () => { throw new DOMException('simulated timeout', 'TimeoutError'); },
});
assert.equal(timedOut.response.status, 503);
assert.deepEqual(timedOut.body, { error: 'Serviço externo indisponível.' });

const secretless = await invoke(request(), {
  env: { GROQ_API_KEY: '' },
  groqFetchImpl: neverCallProvider,
});
assert.equal(secretless.response.status, 503);
assert.equal(providerCalls, 1, 'only the accepted valid request should reach the simulated provider');

console.log('OK — Web Request raw-byte limits, origin, session, consent, field allowlist, disabled flag, Groq payload and simulated failures verified without network.');
