import assert from 'node:assert/strict';
import test from 'node:test';
import { createExternalAI } from '../js/companion/external-ai.js';

const jsonResponse = (body, init = {}) => new Response(JSON.stringify(body), {
  status: 200,
  headers: { 'Content-Type': 'application/json', ...init.headers },
  ...init,
});
const approvedConsent = async () => true;

test('permanece desligado por padrão e não pede consentimento nem chama fetch', async () => {
  let consentCalls = 0;
  let fetchCalls = 0;
  const client = createExternalAI({
    requestConsent: async () => { consentCalls += 1; return true; },
    fetchImpl: async () => { fetchCalls += 1; throw new Error('não deve chamar rede'); },
  });

  assert.deepEqual(await client.ask('Uma pergunta válida'), { kind: 'unavailable' });
  assert.equal(consentCalls, 0);
  assert.equal(fetchCalls, 0);
});

test('recusa ou falha no consentimento não envia a pergunta', async () => {
  let fetchCalls = 0;
  const client = createExternalAI({
    enabled: true,
    requestConsent: async () => false,
    fetchImpl: async () => { fetchCalls += 1; },
  });

  assert.deepEqual(await client.ask('Pergunta privada'), { kind: 'declined' });
  assert.equal(fetchCalls, 0);

  const failingConsent = createExternalAI({ enabled: true, requestConsent: async () => { throw new Error('falha'); } });
  assert.deepEqual(await failingConsent.ask('Outra pergunta'), { kind: 'declined' });
});

test('valida perguntas antes do transporte e limita tamanho', async () => {
  let consentCalls = 0;
  let fetchCalls = 0;
  const client = createExternalAI({
    enabled: true,
    requestConsent: async () => { consentCalls += 1; return true; },
    fetchImpl: async () => { fetchCalls += 1; return jsonResponse({ answer: 'ok' }); },
  });

  for (const question of ['', '   ', null, 10, 'x'.repeat(2_001)]) {
    assert.deepEqual(await client.ask(question), { kind: 'unavailable' });
  }
  assert.equal(consentCalls, 0);
  assert.equal(fetchCalls, 0);
});

test('solicita consentimento em cada envio e transmite apenas consent e pergunta atual', async () => {
  const captured = [];
  let consentCalls = 0;
  const client = createExternalAI({
    enabled: true,
    endpoint: '/api/soso-groq',
    requestConsent: async () => { consentCalls += 1; return true; },
    fetchImpl: async (url, options) => {
      captured.push({ url, options });
      return jsonResponse({ answer: 'Resposta textual.' });
    },
  });

  assert.deepEqual(await client.ask('  Como organizar o dia?  '), { kind: 'answer', answer: 'Resposta textual.' });
  assert.deepEqual(await client.ask('E uma segunda pergunta?'), { kind: 'answer', answer: 'Resposta textual.' });
  assert.equal(consentCalls, 2);
  assert.equal(captured.length, 2);
  for (const { url, options } of captured) {
    assert.equal(url, '/api/soso-groq');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.Accept, 'application/json');
    assert.equal(options.headers['Content-Type'], 'application/json');
    const payload = JSON.parse(options.body);
    assert.deepEqual(Object.keys(payload).sort(), ['consent', 'question']);
    assert.equal(payload.consent, true);
  }
  assert.equal(JSON.parse(captured[0].options.body).question, 'Como organizar o dia?');
  assert.equal(JSON.parse(captured[1].options.body).question, 'E uma segunda pergunta?');
});

test('retorna texto inerte sem interpretar HTML como ação', async () => {
  const client = createExternalAI({
    enabled: true,
    requestConsent: approvedConsent,
    fetchImpl: async () => jsonResponse({ answer: '<script>nao executar</script>' }),
  });

  assert.deepEqual(await client.ask('pergunta'), { kind: 'answer', answer: '<script>nao executar</script>' });
});

test('rejeita content-type incorreto, JSON inválido e formatos de saída não estritos', async (t) => {
  for (const [name, response] of [
    ['tipo incorreto', new Response('{"answer":"ok"}', { headers: { 'Content-Type': 'text/plain' } })],
    ['JSON inválido', new Response('{nope', { headers: { 'Content-Type': 'application/json' } })],
    ['campo adicional', jsonResponse({ answer: 'ok', action: 'run' })],
    ['resposta não textual', jsonResponse({ answer: { text: 'ok' } })],
    ['resposta vazia', jsonResponse({ answer: '  ' })],
    ['resposta longa demais', jsonResponse({ answer: 'x'.repeat(8_001) })],
  ]) {
    await t.test(name, async () => {
      const client = createExternalAI({ enabled: true, requestConsent: approvedConsent, fetchImpl: async () => response });
      assert.deepEqual(await client.ask('pergunta'), { kind: 'unavailable' });
    });
  }
});

test('rejeita corpo de resposta acima do limite', async () => {
  const client = createExternalAI({
    enabled: true,
    requestConsent: approvedConsent,
    fetchImpl: async () => new Response('x'.repeat(32 * 1024 + 1), {
      headers: { 'Content-Type': 'application/json' },
    }),
  });

  assert.deepEqual(await client.ask('pergunta'), { kind: 'unavailable' });
});

test('HTTP e falhas de rede resultam em indisponível e não há retry', async (t) => {
  let calls = 0;
  const httpClient = createExternalAI({
    enabled: true,
    requestConsent: approvedConsent,
    fetchImpl: async () => { calls += 1; return new Response('detalhe privado', { status: 503 }); },
  });
  assert.deepEqual(await httpClient.ask('pergunta'), { kind: 'unavailable' });
  assert.equal(calls, 1);

  const networkClient = createExternalAI({
    enabled: true,
    requestConsent: approvedConsent,
    fetchImpl: async () => { calls += 1; throw new Error('detalhe de rede privado'); },
  });
  assert.deepEqual(await networkClient.ask('pergunta'), { kind: 'unavailable' });
  assert.equal(calls, 2);
});

test('timeout é repassado como AbortSignal e falha sem retry', async () => {
  let calls = 0;
  const client = createExternalAI({
    enabled: true,
    timeoutMs: 5,
    timeoutSignalFactory: () => {
      const controller = new AbortController();
      setTimeout(() => controller.abort(), 5);
      return controller.signal;
    },
    requestConsent: approvedConsent,
    fetchImpl: async (_url, { signal }) => {
      calls += 1;
      assert.equal(signal instanceof AbortSignal, true);
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(new DOMException('timeout simulado', 'TimeoutError')), { once: true });
      });
    },
  });

  assert.deepEqual(await client.ask('pergunta'), { kind: 'unavailable' });
  assert.equal(calls, 1);
});
