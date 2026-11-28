import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../js/companion/companion.js', import.meta.url), 'utf8');
assert.match(source, /findLearnedCorrection\(state\.corrections, question, state\.activeSpeaker\)/);
assert.match(source, /rememberCorrection\(state\.corrections/);
assert.match(source, /corrections: Array\.isArray\(loaded\.corrections\)/);
assert.match(source, /corrections: state\.corrections/);
assert.match(source, /window\.prompt\('Qual seria a resposta correta/);
assert.match(source, /mesma pergunta no mesmo perfil/);
assert.match(source, /não vou inventar uma resposta nova sem uma correção explícita/i);
assert.match(source, /function handleFeedback\(button\)/);
console.log('OK — feedback explícito integrado à conversa e persistência do Pestinha.');
