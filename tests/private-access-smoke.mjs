import assert from 'node:assert/strict';
import { createHmac, randomBytes, scryptSync } from 'node:crypto';
import pair from '../api/auth/pair.js';
import me from '../api/auth/me.js';
import logout from '../api/auth/logout.js';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const proxySource = readFileSync(new URL('../proxy.js', import.meta.url), 'utf8');
const matcherDeclaration = proxySource.match(/matcher:\s*(\[[^\n]+\])/);
assert(matcherDeclaration, 'O middleware deve declarar o matcher de rotas.');
const [matcherPattern] = vm.runInNewContext(matcherDeclaration[1]);
const protectedPath = new RegExp(`^${matcherPattern}$`);
for (const path of ['/js/app.js', '/css/piano-3d-touch.css', '/fonts/site.woff2', '/assets/piano-kittens.png']) {
  assert(protectedPath.test(path), `O ativo privado ${path} deve passar pelo middleware.`);
}
for (const path of ['/login.html', '/api/auth/pair', '/api/auth/me', '/api/auth/logout']) {
  assert(!protectedPath.test(path), `A rota pública ${path} não deve ser redirecionada pelo middleware.`);
}

class MockResponse {
  headers = {};
  statusCode = 200;
  body = null;
  setHeader(name, value) { this.headers[name.toLowerCase()] = value; }
  status(code) { this.statusCode = code; return this; }
  json(value) { this.body = value; return this; }
}

const secret = randomBytes(48).toString('base64url');
const code = randomBytes(16).toString('base64url');
const computerCode = randomBytes(16).toString('base64url');
const salt = randomBytes(16).toString('hex');
const codeHash = `scrypt$${salt}$${scryptSync(code, salt, 64).toString('hex')}`;
const computerSalt = randomBytes(16).toString('hex');
const computerCodeHash = `scrypt$${computerSalt}$${scryptSync(computerCode, computerSalt, 64).toString('hex')}`;
process.env.SESSION_SECRET = secret;
process.env.DEVICE_PAIRING_CODES_JSON = JSON.stringify([
  { username: 'pietro', displayName: 'Pietro', codeHash, expiresAt: Date.now() + 60_000 },
]);
process.env.DEVICE_PAIRING_CODES_EXTRA_JSON = JSON.stringify([
  { username: 'pietro', displayName: 'Pietro (computador)', codeHash: computerCodeHash, expiresAt: Date.now() + 60_000 },
]);

const req = {
  method: 'POST',
  headers: { origin: 'https://nosso-tempo.test', host: 'nosso-tempo.test' },
  body: { code },
};
const paired = new MockResponse();
await pair(req, paired);
assert.equal(paired.statusCode, 200, 'Um código vigente deve autorizar o aparelho.');
assert.deepEqual(paired.body.user, { id: 'pietro', name: 'Pietro' });
const computerPair = new MockResponse();
await pair({ ...req, body: { code: computerCode } }, computerPair);
assert.equal(computerPair.statusCode, 200, 'Um código separado na variável extra deve autorizar o computador.');
assert.deepEqual(computerPair.body.user, { id: 'pietro', name: 'Pietro (computador)' });
const cookie = paired.headers['set-cookie'];
assert.match(cookie, /HttpOnly/);
assert.match(cookie, /Secure/);
assert.match(cookie, /SameSite=Lax/);
assert.match(cookie, /Max-Age=15552000/);
assert(!cookie.includes(code), 'O código não deve ser colocado no cookie.');

const session = new MockResponse();
me({ method: 'GET', headers: { cookie: cookie.split(';')[0] } }, session);
assert.equal(session.statusCode, 200, 'A sessão assinada deve ser aceita pelo endpoint /me.');
assert.deepEqual(session.body, { authenticated: true, user: { id: 'pietro', name: 'Pietro' } });
assert.equal(session.headers['cache-control'], 'no-store');

const anonymous = new MockResponse();
me({ method: 'GET', headers: {} }, anonymous);
assert.equal(anonymous.statusCode, 401, 'Visitantes anônimos devem receber JSON 401 em /me.');
assert.deepEqual(anonymous.body, { authenticated: false });
assert.equal(anonymous.headers['cache-control'], 'no-store');

const signedToken = cookie.split(';')[0].slice('nosso_tempo_session='.length);
const extraSegment = new MockResponse();
me({ method: 'GET', headers: { cookie: `nosso_tempo_session=${signedToken}.suffix` } }, extraSegment);
assert.equal(extraSegment.statusCode, 401, 'Um token com segmentos extras deve ser negado em /me.');

const badCode = new MockResponse();
await pair({ ...req, body: { code: 'not-the-code' } }, badCode);
assert.equal(badCode.statusCode, 401, 'Código incorreto deve ser negado.');

const badOrigin = new MockResponse();
await pair({ ...req, headers: { origin: 'https://attacker.test', host: 'nosso-tempo.test' } }, badOrigin);
assert.equal(badOrigin.statusCode, 403, 'Origem cross-site deve ser negada.');

const wrongMethod = new MockResponse();
await pair({ ...req, method: 'GET' }, wrongMethod);
assert.equal(wrongMethod.statusCode, 405, 'Método diferente de POST deve ser negado.');

const oldPayload = Buffer.from(JSON.stringify({ sub: 'pietro', name: 'Pietro', exp: Date.now() - 1 })).toString('base64url');
const oldSignature = createHmac('sha256', secret).update(oldPayload).digest('base64url');
const expiredSession = new MockResponse();
me({ method: 'GET', headers: { cookie: `nosso_tempo_session=${oldPayload}.${oldSignature}` } }, expiredSession);
assert.equal(expiredSession.statusCode, 401, 'Sessão expirada deve ser negada.');

const loggedOut = new MockResponse();
logout({ method: 'POST' }, loggedOut);
assert.equal(loggedOut.statusCode, 200);
assert.match(loggedOut.headers['set-cookie'], /Max-Age=0/);

process.env.DEVICE_PAIRING_CODES_JSON = JSON.stringify([
  { username: 'pietro', displayName: 'Pietro', codeHash, expiresAt: Date.now() - 1 },
]);
process.env.DEVICE_PAIRING_CODES_EXTRA_JSON = '[]';
const expiredCode = new MockResponse();
await pair(req, expiredCode);
assert.equal(expiredCode.statusCode, 503, 'Configuração sem códigos vigentes deve falhar explicitamente.');

console.log('OK — pareamento com código, cookie seguro de 180 dias, /me JSON, origem, logout e expiração.');
