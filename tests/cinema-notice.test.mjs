import test from 'node:test';
import assert from 'node:assert/strict';
import { getCinemaNotice } from '../js/companion/cinema-notice.js';

test('aviso de enviado distingue confirmação local de recebimento', () => {
  const notice = getCinemaNotice({ status: 'sent' });
  assert.match(notice, /confirmou o envio/);
  assert.match(notice, /não prova/);
});

test('aviso de recebido oferece ações sem executar nenhuma', () => {
  assert.match(getCinemaNotice({ status: 'received' }), /entrar, recusar/);
});

test('estados guardado, visto, erro e desconhecido têm resultado seguro', () => {
  assert.match(getCinemaNotice({ status: 'deferred' }), /guardado/);
  assert.match(getCinemaNotice({ status: 'viewed' }), /marcado como visto/);
  assert.match(getCinemaNotice({ status: 'error' }), /não confirmou/);
  assert.equal(getCinemaNotice({ status: 'unknown' }), '');
});
