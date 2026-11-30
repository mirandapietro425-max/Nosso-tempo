import assert from 'node:assert/strict';
import test from 'node:test';

import {
  checkSosoRateLimit,
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_TIMEOUT_MS,
  RATE_LIMIT_WINDOW_SECONDS,
} from '../api/_lib/soso-rate-limit.js';

const TEST_ENV = Object.freeze({
  UPSTASH_REDIS_REST_KV_REST_API_URL: 'https://redis.example.invalid',
  UPSTASH_REDIS_REST_KV_REST_API_TOKEN: 'test-only-token-placeholder',
  SOSO_RATE_LIMIT_HMAC_SECRET: 'test-only-hmac-secret-with-at-least-32-characters',
});
const AUTHORIZED_CLAIMS = Object.freeze({ sub: 'pietro' });

function response(body, status = 200, contentType = 'application/json; charset=utf-8') {
  return new Response(body, {
    status,
    headers: { 'Content-Type': contentType },
  });
}

function transactionResult(increment, expiration, ttlMilliseconds) {
  return [
    { result: increment },
    { result: expiration },
    { result: ttlMilliseconds },
  ];
}

class FakeUpstash {
  #tail = Promise.resolve();

  constructor() {
    this.now = 1_000_000;
    this.entries = new Map();
    this.requests = [];
    this.maxCounterSeen = 0;
    this.mode = 'ok';
  }

  advance(milliseconds) {
    this.now += milliseconds;
  }

  async fetch(url, options) {
    this.requests.push({ url, options });
    if (this.mode === 'network-error') throw new TypeError('simulated network failure');
    if (this.mode === 'timeout') {
      return new Promise((_resolve, reject) => {
        options.signal.addEventListener('abort', () => {
          reject(new DOMException('simulated abort', 'AbortError'));
        }, { once: true });
      });
    }
    if (this.mode === 'http-500') return response('{"error":"private detail"}', 500);
    if (this.mode === 'bad-json') return response('{invalid json');
    if (this.mode === 'wrong-content-type') return response('not json', 200, 'text/plain');
    if (this.mode === 'oversized') return response('x'.repeat(4 * 1024 + 1));

    const commands = JSON.parse(options.body);
    const results = await this.#multiExec(commands);
    if (this.mode === 'transaction-error') {
      return response(JSON.stringify({ error: 'private transaction detail' }));
    }
    if (this.mode === 'command-error') {
      return response(JSON.stringify([results[0], { error: 'private command detail' }, results[2]]));
    }
    if (this.mode === 'extra-fields') {
      return response(JSON.stringify([{ ...results[0], extra: true }, results[1], results[2]]));
    }
    if (this.mode === 'wrong-arity') return response(JSON.stringify(results.slice(0, 2)));
    if (this.mode === 'string-count') {
      return response(JSON.stringify([{ result: String(results[0].result) }, results[1], results[2]]));
    }
    if (this.mode === 'bad-ttl') {
      return response(JSON.stringify([results[0], results[1], { result: -1 }]));
    }
    return response(JSON.stringify(results));
  }

  #multiExec(commands) {
    const executeAtomically = () => commands.map((command) => this.#apply(command));
    const current = this.#tail.then(executeAtomically, executeAtomically);
    this.#tail = current.then(() => undefined, () => undefined);
    return current;
  }

  #apply(command) {
    const [operation, key, ...args] = command;
    let entry = this.entries.get(key);
    if (entry && entry.expiresAt !== null && entry.expiresAt <= this.now) {
      this.entries.delete(key);
      entry = undefined;
    }

    if (operation === 'INCR') {
      const count = (entry?.count || 0) + 1;
      this.entries.set(key, {
        count,
        expiresAt: entry?.expiresAt ?? null,
      });
      this.maxCounterSeen = Math.max(this.maxCounterSeen, count);
      return { result: count };
    }

    if (operation === 'EXPIRE') {
      const seconds = Number(args[0]);
      const onlyIfNoExpiration = args[1] === 'NX';
      if (!entry || (onlyIfNoExpiration && entry.expiresAt !== null)) return { result: 0 };
      entry.expiresAt = this.now + seconds * 1_000;
      return { result: 1 };
    }

    if (operation === 'PTTL') {
      if (!entry) return { result: -2 };
      if (entry.expiresAt === null) return { result: -1 };
      return { result: Math.max(0, entry.expiresAt - this.now) };
    }

    return { error: 'ERR unknown command' };
  }
}

function makeChecker(fake, options = {}) {
  return (sub = AUTHORIZED_CLAIMS.sub) => checkSosoRateLimit({
    claims: { sub },
    env: TEST_ENV,
    fetchImpl: fake.fetch.bind(fake),
    ...options,
  });
}

test('envia exatamente INCR, EXPIRE NX e PTTL em /multi-exec com sub opaco', async () => {
  const fake = new FakeUpstash();
  const result = await makeChecker(fake)();
  const call = fake.requests[0];

  assert.deepEqual(result, { status: 'allowed' });
  assert.equal(fake.requests.length, 1);
  assert.equal(call.url, 'https://redis.example.invalid/multi-exec');
  assert.equal(call.options.method, 'POST');
  assert.equal(call.options.redirect, 'error');
  assert.equal(call.options.headers.Authorization, `Bearer ${TEST_ENV.UPSTASH_REDIS_REST_KV_REST_API_TOKEN}`);
  assert.equal(call.options.headers['Content-Type'], 'application/json');

  const commands = JSON.parse(call.options.body);
  assert.equal(commands.length, 3);
  const key = commands[0][1];
  assert.match(key, /^soso:rate-limit:v1:[a-f0-9]{64}$/);
  assert.ok(!call.options.body.includes(AUTHORIZED_CLAIMS.sub));
  assert.deepEqual(commands, [
    ['INCR', key],
    ['EXPIRE', key, String(RATE_LIMIT_WINDOW_SECONDS), 'NX'],
    ['PTTL', key],
  ]);
});

test('mantém compatibilidade com aliases REST genéricos de configuração direta', async () => {
  const fake = new FakeUpstash();
  const env = {
    ...TEST_ENV,
    UPSTASH_REDIS_REST_URL: 'https://direct.example.invalid',
    UPSTASH_REDIS_REST_TOKEN: 'direct-test-token-placeholder',
  };

  const result = await checkSosoRateLimit({
    claims: AUTHORIZED_CLAIMS,
    env,
    fetchImpl: fake.fetch.bind(fake),
  });

  assert.deepEqual(result, { status: 'allowed' });
  assert.equal(fake.requests[0].url, 'https://direct.example.invalid/multi-exec');
  assert.equal(fake.requests[0].options.headers.Authorization, 'Bearer direct-test-token-placeholder');
});

test('20 chamadas concorrentes para a mesma conta permitem exatamente cinco', async () => {
  const fake = new FakeUpstash();
  const check = makeChecker(fake);
  const results = await Promise.all(Array.from({ length: 20 }, () => check()));

  assert.equal(results.filter((item) => item.status === 'allowed').length, RATE_LIMIT_MAX_REQUESTS);
  assert.equal(results.filter((item) => item.status === 'limited').length, 20 - RATE_LIMIT_MAX_REQUESTS);
  assert.equal(results.filter((item) => item.status === 'unavailable').length, 0);
  assert.equal(fake.requests.length, 20, 'uma transação por chamada; sem retry');
  assert.equal(fake.maxCounterSeen, 20, 'nenhum incremento perdido na simulação atômica');
  for (const item of results.filter((value) => value.status === 'limited')) {
    assert.ok(Number.isSafeInteger(item.retryAfterSeconds));
    assert.ok(item.retryAfterSeconds >= 1 && item.retryAfterSeconds <= RATE_LIMIT_WINDOW_SECONDS);
  }
});

test('EXPIRE NX preserva a janela original e a conta volta a ser permitida após expirar', async () => {
  const fake = new FakeUpstash();
  const check = makeChecker(fake);

  assert.deepEqual(await check(), { status: 'allowed' });
  const key = JSON.parse(fake.requests[0].options.body)[0][1];
  const originalExpiry = fake.entries.get(key).expiresAt;

  fake.advance(20_000);
  for (let i = 1; i < RATE_LIMIT_MAX_REQUESTS; i += 1) {
    assert.deepEqual(await check(), { status: 'allowed' });
  }
  assert.equal(fake.entries.get(key).expiresAt, originalExpiry, 'NX não renova o TTL');

  const blocked = await check();
  assert.equal(blocked.status, 'limited');
  assert.equal(blocked.retryAfterSeconds, 40);

  fake.advance(40_000);
  assert.deepEqual(await check(), { status: 'allowed' });
});

test('contas permitidas distintas usam chaves HMAC distintas e contadores independentes', async () => {
  const fake = new FakeUpstash();
  const check = makeChecker(fake);

  for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i += 1) assert.equal((await check('pietro')).status, 'allowed');
  assert.equal((await check('pietro')).status, 'limited');
  assert.equal((await check('emilly')).status, 'allowed');

  const keyA = JSON.parse(fake.requests[0].options.body)[0][1];
  const keyB = JSON.parse(fake.requests.at(-1).options.body)[0][1];
  assert.notEqual(keyA, keyB);
  assert.ok(!keyA.includes('pietro') && !keyB.includes('emilly'));
});

test('configuração ausente, inválida ou claims não allowlisted falha antes de fetch', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; throw new Error('não deve chamar fetch'); };
  const cases = [
    { claims: undefined, env: TEST_ENV },
    { claims: {}, env: TEST_ENV },
    { claims: { sub: 'other' }, env: TEST_ENV },
    { claims: AUTHORIZED_CLAIMS, env: {} },
    { claims: AUTHORIZED_CLAIMS, env: { ...TEST_ENV, UPSTASH_REDIS_REST_URL: 'http://redis.example.invalid' } },
    { claims: AUTHORIZED_CLAIMS, env: { ...TEST_ENV, UPSTASH_REDIS_REST_URL: 'https://user:pass@redis.example.invalid' } },
    { claims: AUTHORIZED_CLAIMS, env: { ...TEST_ENV, UPSTASH_REDIS_REST_URL: 'https://redis.example.invalid/path' } },
    { claims: AUTHORIZED_CLAIMS, env: { ...TEST_ENV, UPSTASH_REDIS_REST_TOKEN: '' } },
    { claims: AUTHORIZED_CLAIMS, env: { ...TEST_ENV, SOSO_RATE_LIMIT_HMAC_SECRET: 'short' } },
  ];

  for (const input of cases) {
    assert.deepEqual(await checkSosoRateLimit({ ...input, fetchImpl }), { status: 'unavailable' });
  }
  assert.equal(calls, 0);
});

test('erro HTTP, erro de rede, timeout e retry lógico não repetem chamadas', async (t) => {
  for (const mode of ['http-500', 'network-error', 'timeout']) {
    await t.test(mode, async () => {
      const fake = new FakeUpstash();
      fake.mode = mode;
      const result = await makeChecker(fake)('pietro');
      assert.deepEqual(result, { status: 'unavailable' });
      assert.equal(fake.requests.length, 1);
    });
  }

  const failingFetch = async () => { throw new Error('simulated'); };
  const timeout = await checkSosoRateLimit({
    claims: AUTHORIZED_CLAIMS,
    env: TEST_ENV,
    fetchImpl: failingFetch,
    timeoutMs: 0,
  });
  assert.deepEqual(timeout, { status: 'unavailable' });
  assert.equal(RATE_LIMIT_TIMEOUT_MS, 1_500);
});

test('JSON, content-type, transação, comandos e campos malformados falham fechados', async (t) => {
  for (const mode of [
    'bad-json',
    'wrong-content-type',
    'oversized',
    'transaction-error',
    'command-error',
    'extra-fields',
    'wrong-arity',
    'string-count',
    'bad-ttl',
  ]) {
    await t.test(mode, async () => {
      const fake = new FakeUpstash();
      fake.mode = mode;
      assert.deepEqual(await makeChecker(fake)(), { status: 'unavailable' });
      assert.equal(fake.requests.length, 1);
    });
  }

  for (const payload of [
    null,
    { error: 'transaction rejected' },
    [{ result: 1 }, { result: 1 }],
    [{ result: 0 }, { result: 1 }, { result: 60_000 }],
    [{ result: 1.5 }, { result: 1 }, { result: 60_000 }],
    [{ result: 1 }, { result: 2 }, { result: 60_000 }],
    [{ result: 1 }, { result: 1 }, { result: -1 }],
    [{ result: 1 }, { result: 1 }, { result: 60_001 }],
    [{ result: 1, unexpected: true }, { result: 1 }, { result: 60_000 }],
  ]) {
    await t.test(`payload inválido ${JSON.stringify(payload)}`, async () => {
      const fetchImpl = async () => response(JSON.stringify(payload));
      assert.deepEqual(await checkSosoRateLimit({
        claims: AUTHORIZED_CLAIMS,
        env: TEST_ENV,
        fetchImpl,
      }), { status: 'unavailable' });
    });
  }
});
