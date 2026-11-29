import assert from 'node:assert/strict';
import { scryptSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { signSession, getSessionFromRequest } from '../api/_lib/session.js';
import authLogin from '../api/auth/login.js';
import authPair from '../api/auth/pair.js';
import authMe from '../api/auth/me.js';
import pestinhaMemory from '../api/pestinha-memory.js';

const proxySource = readFileSync(new URL('../proxy.js', import.meta.url), 'utf8');
const loginSource = readFileSync(new URL('../login.html', import.meta.url), 'utf8');
const companionSource = readFileSync(new URL('../js/companion/companion.js', import.meta.url), 'utf8');
assert.match(proxySource, /PRIVATE_ACCESS_ENABLED !== 'true'/);
assert.match(proxySource, /PUBLIC_AUTH_PATHS[\s\S]*?['"]\/api\/auth\/pair['"]/,
  'A rota de pareamento precisa permanecer pública para que um navegador novo possa entrar.');
assert.match(proxySource, /matcher:.*api\/auth\/\(\?:login\|logout\|me\|pair\)/,
  'O middleware não deve interceptar a rota pública de pareamento.');
assert.match(proxySource, /application\/json/);
assert.match(loginSource, /Autorize este navegador/);
assert.match(loginSource, /fetch\('\/api\/auth\/pair'/);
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

const expiresAt = Date.now() + 60_000;
function pairingEntry(code, salt) {
  return {
    username: 'pietro',
    displayName: 'Pietro',
    expiresAt,
    codeHash: `scrypt$${salt}$${scryptSync(code, salt, 64).toString('hex')}`,
  };
}
const pairingCode = 'test-only-desktop-pair-code';
const existingPairingCode = 'test-only-primary-pair-code';
const extraPairingCode = 'test-only-extra-pair-code';
process.env.DEVICE_PAIRING_CODES_JSON = JSON.stringify([pairingEntry(existingPairingCode, 'b'.repeat(32))]);
process.env.DEVICE_PAIRING_CODES_EXTRA_JSON = JSON.stringify([pairingEntry(extraPairingCode, 'c'.repeat(32))]);
process.env.DEVICE_PAIRING_CODES_DESKTOP_JSON = JSON.stringify([pairingEntry(pairingCode, 'a'.repeat(32))]);
const throttledIp = '192.0.2.80';
for (let attempt = 0; attempt < 5; attempt += 1) {
  const invalidRes = responseMock();
  await authPair({
    method: 'POST',
    headers: { host: 'example.test', origin: 'https://example.test', 'x-forwarded-for': throttledIp },
    body: { code: 'not-the-pairing-code' },
  }, invalidRes);
  assert.equal(invalidRes.statusCode, 401);
}
const limitedRes = responseMock();
await authPair({
  method: 'POST',
  headers: { host: 'example.test', origin: 'https://example.test', 'x-forwarded-for': throttledIp },
  body: { code: pairingCode },
}, limitedRes);
assert.equal(limitedRes.statusCode, 429);
assert.match(limitedRes.headers['Retry-After'], /^\d+$/);

const pairRes = responseMock();
await authPair({
  method: 'POST',
  headers: { host: 'example.test', origin: 'https://example.test', 'x-forwarded-for': '192.0.2.81' },
  body: { code: pairingCode },
}, pairRes);
assert.equal(pairRes.statusCode, 200);
assert.equal(pairRes.body.user.id, 'pietro');
assert.match(pairRes.headers['Set-Cookie'], /HttpOnly; Secure; SameSite=Lax/);
const pairedCookie = pairRes.headers['Set-Cookie'].split(';')[0];
assert.equal(getSessionFromRequest(req(pairedCookie), secret)?.sub, 'pietro');
for (const [code, ip] of [[existingPairingCode, '192.0.2.82'], [extraPairingCode, '192.0.2.83']]) {
  const existingPairRes = responseMock();
  await authPair({
    method: 'POST',
    headers: { host: 'example.test', origin: 'https://example.test', 'x-forwarded-for': ip },
    body: { code },
  }, existingPairRes);
  assert.equal(existingPairRes.statusCode, 200, 'desktop code must not replace existing code arrays');
}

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
  delete process.env.DEVICE_PAIRING_CODES_JSON;
  delete process.env.DEVICE_PAIRING_CODES_EXTRA_JSON;
  delete process.env.DEVICE_PAIRING_CODES_DESKTOP_JSON;
  delete process.env.GITHUB_DATA_REPO;
  delete process.env.GITHUB_DATA_TOKEN;
  delete process.env.GITHUB_DATA_BRANCH;
  delete process.env.MEMORY_ENCRYPTION_KEY;
}

console.log('OK — sessão, pareamento de navegador, JSON 401, opt-in, no-store e bloqueio de sobrescrita remota verificados.');
