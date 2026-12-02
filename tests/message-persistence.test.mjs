import assert from 'node:assert/strict';
import test from 'node:test';
import { filterPersistableMessages } from '../js/companion/message-persistence.js';

test('exclui respostas de provedores externos e itens temporários do histórico salvo', () => {
  const messages = [
    { role: 'assistant', text: 'boas-vindas', welcome: true },
    { role: 'user', text: 'pergunta comum' },
    { role: 'assistant', text: 'resposta externa', externalProvider: 'Groq' },
    { role: 'assistant', text: '', pending: true },
    { role: 'assistant', text: 'resposta local' },
  ];

  assert.deepEqual(filterPersistableMessages(messages), [messages[1], messages[4]]);
  assert.deepEqual(filterPersistableMessages(messages, 1), [messages[4]]);
  assert.deepEqual(filterPersistableMessages(messages, 0), []);
  assert.deepEqual(filterPersistableMessages(null), []);
  assert.deepEqual(filterPersistableMessages(messages, Infinity), [messages[1], messages[4]]);
  assert.throws(() => filterPersistableMessages(messages, -1), RangeError);
  assert.throws(() => filterPersistableMessages(messages, 1.5), RangeError);
});
