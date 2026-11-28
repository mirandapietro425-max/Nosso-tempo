import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classifyWakeUtterance } from '../js/companion/voice-session.js';

const companion = readFileSync(new URL('../js/companion/companion.js', import.meta.url), 'utf8');
const voice = readFileSync(new URL('../js/companion/voice-session.js', import.meta.url), 'utf8');
const music = readFileSync(new URL('../js/companion/music-intents.js', import.meta.url), 'utf8');

assert.match(companion, /name: 'Soso'/, 'o nome padrão deve ser Soso');
assert.match(companion, /\.\.\.loaded, version: 2,\s*name: 'Soso'/, 'estado salvo antigo deve migrar para Soso');
assert.doesNotMatch(companion, /Pestinha/, 'o nome antigo não pode aparecer na interface do companheiro');
assert.doesNotMatch(voice, /pestinha\b/i, 'a palavra de chamada antiga não deve continuar ativa');
assert.doesNotMatch(music, /pestinha\b/i, 'o parser musical deve usar a chamada nova');
assert.deepEqual(classifyWakeUtterance('Soso, pode tocar Photograph'), {
  type: 'wake',
  text: 'pode tocar Photograph',
});

// APIs, rotas e eventos legados continuam fora do contrato visível e não são renomeados aqui.
assert.match(companion, /pestinha-v1/);
assert.match(companion, /\/api\/pestinha-memory/);

console.log('OK — nome visível Soso, chamada de voz e migração de estado verificados; contratos legados preservados.');
