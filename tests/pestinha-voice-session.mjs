import assert from 'node:assert/strict';
import { classifyWakeUtterance, VOICE_CONVERSATION_IDLE_MS } from '../js/companion/voice-session.js';

assert.deepEqual(classifyWakeUtterance('Soso, oi', false), { type: 'wake', text: 'oi' });
assert.deepEqual(classifyWakeUtterance('Ei Soso: como funciona?', false), { type: 'wake', text: 'como funciona?' });
assert.deepEqual(classifyWakeUtterance('E como faço isso no celular?', true), { type: 'continue', text: 'E como faço isso no celular?' });
assert.deepEqual(classifyWakeUtterance('Oi, oi…', true), { type: 'continue', text: 'Oi, oi…' });
assert.deepEqual(classifyWakeUtterance('Oi, oi…', false), { type: 'ignore', text: '' });
assert.deepEqual(classifyWakeUtterance('E como faço isso no celular?', false), { type: 'ignore', text: '' });
assert.equal(classifyWakeUtterance('Soso, agora não', true).type, 'stop');
assert.equal(classifyWakeUtterance('Agora não, fica quietinho', true).type, 'stop');
assert.equal(classifyWakeUtterance('Para, Soso', true).type, 'stop');
assert.equal(classifyWakeUtterance('Pode parar de ouvir', true).type, 'stop');
assert.equal(classifyWakeUtterance('Silêncio', true).type, 'stop');
assert.equal(VOICE_CONVERSATION_IDLE_MS, 45000);

console.log('OK — Oi, oi é aceito após ativação explícita; a espera ociosa segue protegida contra ativação involuntária.');
