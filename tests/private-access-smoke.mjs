import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { signSession, getSessionFromRequest } from '../api/_lib/session.js';
import authLogin from '../api/auth/login.js';
import authMe from '../api/auth/me.js';
import pestinhaMemory from '../api/pestinha-memory.js';

const proxySource = readFileSync(new URL('../proxy.js', import.meta.url), 'utf8');
const companionSource = readFileSync(new URL('../js/companion/companion.js', import.meta.url), 'utf8');
assert.match(proxySource, /PRIVATE_ACCESS_ENABLED !== 'true'/);
assert.match(proxySource, /'\/api\/auth\/me'/);
assert.match(proxySource, /application\/json/);
assert.match(companionSource, /remoteMemoryReady/);
assert.match(companionSource, /!remoteUserId \|\| !remoteMemoryReady \|\| !sessionReady/);

const secret = 'test-only-session-secret-'.padEnd(40, 'x');
const token = signSession({ sub: 'pietro', name: 'Pietro', exp: Date.now() + 60_000 }, secret);
const req = cookie => ({ method: 'GET', headers: { cookie: cookie || '', host: 'example.test' } });
assert.equal(getSessionFromRequest(req(`other=1; nosso_tempo_session=${token}`), secret)?.sub, 'pietro');
assert.equal(getSessionFromRequest(req(`nosso_tempo_session=${signSession({ sub: 'unknown', exp: Date.now() + 60_000 }, secret)}`), secret), null);
assert.equal(getSessionFromRequest(req(`nosso_tempo_session=${signSession({ sub: 'pietro', exp: Date.now() - 1 }, secret)}`), secret), null);

function responseMock() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; },
  };
}
const unauthRes = responseMock();
authMe(req(''), unauthRes);
assert.equal(unauthRes.statusCode, 401);
assert.deepEqual(unauthRes.body, { authenticated: false });
assert.match(unauthRes.headers['Cache-Control'], /private, no-store/);
const authRes = responseMock();
process.env.SESSION_SECRET = secret;
authMe(req(`nosso_tempo_session=${token}`), authRes);
assert.equal(authRes.statusCode, 200);
assert.equal(authRes.body.user.id, 'pietro');

delete process.env.SITE_USERS_JSON;
const loginConfigRes = responseMock();
await authLogin({ method: 'POST', headers: { host: 'example.test' }, body: { username: 'pietro', password: 'not-a-real-password' } }, loginConfigRes);
assert.equal(loginConfigRes.statusCode, 503);
assert.match(loginConfigRes.body.error, /Autenticação ainda não configurada/);

process.env.GITHUB_DATA_REPO = 'owner/private-data';
process.env.GITHUB_DATA_TOKEN = 'test-token-only';
process.env.GITHUB_DATA_BRANCH = 'main';
process.env.MEMORY_ENCRYPTION_KEY = 'test-only-encryption-key';
const originalFetch = globalThis.fetch;
let calls = 0;
globalThis.fetch = async () => {
  calls += 1;
  return new Response(JSON.stringify({ message: 'simulated GitHub read failure' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
};
try {
  const saveReq = { method: 'PUT', headers: { ...req(`nosso_tempo_session=${token}`).headers, origin: 'https://example.test' }, body: { memories: [{ text: 'local state' }] } };
  const saveRes = responseMock();
  await pestinhaMemory(saveReq, saveRes);
  assert.equal(saveRes.statusCode, 503);
  assert.equal(calls, 1, 'must not issue GitHub PUT when the snapshot read fails');
  assert.match(saveRes.headers['Cache-Control'], /private, no-store/);
} finally {
  globalThis.fetch = originalFetch;
  delete process.env.SESSION_SECRET;
  delete process.env.GITHUB_DATA_REPO;
  delete process.env.GITHUB_DATA_TOKEN;
  delete process.env.GITHUB_DATA_BRANCH;
  delete process.env.MEMORY_ENCRYPTION_KEY;
}

console.log('OK — sessão, JSON 401, opt-in, no-store e bloqueio de sobrescrita remota verificados.');
