import assert from 'node:assert/strict';
import test from 'node:test';
import { shouldShowSosoWelcomeArt } from '../js/companion/welcome-art-state.js';

test('mostra a vinheta apenas na mensagem local inicial de boas-vindas', () => {
  assert.equal(shouldShowSosoWelcomeArt([{
    role: 'assistant',
    welcome: true,
    text: 'Oi! Eu sou o Soso.',
  }]), true);
});

test('não mostra a vinheta sem mensagem, após conversa ou em avisos de terceiros', () => {
  assert.equal(shouldShowSosoWelcomeArt([]), false);
  assert.equal(shouldShowSosoWelcomeArt(null), false);
  assert.equal(shouldShowSosoWelcomeArt([
    { role: 'assistant', welcome: true, text: 'Boas-vindas' },
    { role: 'user', text: 'Oi' },
  ]), false);
  assert.equal(shouldShowSosoWelcomeArt([{
    role: 'assistant',
    welcome: true,
    source: 'watchparty-invite',
    text: 'Convite recebido',
  }]), false);
  assert.equal(shouldShowSosoWelcomeArt([{
    role: 'assistant',
    welcome: true,
    pending: true,
  }]), false);
});
