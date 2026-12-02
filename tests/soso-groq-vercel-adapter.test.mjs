import assert from 'node:assert/strict';
import test from 'node:test';
import { Readable } from 'node:stream';
import { signSession } from '../api/_lib/session.js';
import { config, createVercelNodeHandler } from '../api/soso-groq.js';

const sessionSecret = 'adapter-test-session-secret'.padEnd(40, 'x');
const session = signSession({ sub: 'pietro', exp: Date.now() + 60_000 }, sessionSecret);
const apiKey = 'test-only-groq-key-never-real';

function nodeRequest({ cookie = `nosso_tempo_session=${session}`, body = { consent: true, question: 'Responda apenas: Soso funcionando.' } } = {}) {
  const raw = JSON.stringify(body);
  const req = Readable.from([Buffer.from(raw)]);
  req.method = 'POST';
  req.url = '/api/soso-groq';
  req.headers = {
    host: 'example.test',
    origin: 'https://example.test',
    'x-forwarded-proto': 'https',
    cookie,
    'content-type': 'application/json',
    'content-length': String(Buffer.byteLength(raw)),
  };
  return req;
}

function nodeResponse() {
  return {
    headers: {},
    statusCode: 200,
    headersSent: false,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    end(body = '') {
      this.body = Buffer.from(body).toString('utf8');
      this.headersSent = true;
    },
  };
}

test('Vercel route uses Node functions with body parser disabled', () => {
  assert.deepEqual(config, { api: { bodyParser: false } });
});

test('Node/Vercel adapter returns the Groq answer for a valid, consented request', async () => {
  let providerCalls = 0;
  const handler = createVercelNodeHandler({
    env: { SESSION_SECRET: sessionSecret, GROQ_ENABLED: 'true', GROQ_API_KEY: apiKey },
    rateLimitImpl: async () => ({ status: 'allowed' }),
    groqFetchImpl: async (_url, options) => {
      providerCalls += 1;
      assert.equal(options.headers.Authorization, `Bearer ${apiKey}`);
      const sent = JSON.parse(options.body);
      assert.equal(sent.messages[1].content, 'Responda apenas: Soso funcionando.');
      return new Response(JSON.stringify({ choices: [{ message: { content: 'Soso funcionando.' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });
  const response = nodeResponse();

  await handler(nodeRequest(), response);

  assert.equal(response.statusCode, 200);
  assert.match(response.headers['cache-control'], /private, no-store/);
  assert.deepEqual(JSON.parse(response.body), { answer: 'Soso funcionando.' });
  assert.equal(providerCalls, 1);
});

test('Node/Vercel adapter rejects a request without a paired session before provider access', async () => {
  let providerCalls = 0;
  const handler = createVercelNodeHandler({
    env: { SESSION_SECRET: sessionSecret, GROQ_ENABLED: 'true', GROQ_API_KEY: apiKey },
    rateLimitImpl: async () => ({ status: 'allowed' }),
    groqFetchImpl: async () => { providerCalls += 1; throw new Error('must not call provider'); },
  });
  const response = nodeResponse();

  await handler(nodeRequest({ cookie: '' }), response);

  assert.equal(response.statusCode, 401);
  assert.equal(providerCalls, 0);
  assert.deepEqual(JSON.parse(response.body), { error: 'Sessão inválida.' });
});
