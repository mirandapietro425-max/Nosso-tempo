import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../js/watchparty.js', import.meta.url), 'utf8');

for (const label of [
  'Vídeo que chegou para você',
  'Entrar',
  'Ver depois',
  'Recusar',
  'Abrir no YouTube',
]) assert.match(source, new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

assert.match(source, /_saveDeferredInvite\(data\)/);
assert.match(source, /localStorage\.setItem\(key, JSON\.stringify\(data\)\)/);
assert.match(source, /status: 'deferred'/);
assert.match(source, /videoStatus\s*:\s*'sent'/);
assert.match(source, /videoMode\s*:\s*'remote'/);
assert.match(source, /watchparty:video-state/);
assert.match(source, /_clearDeferredInvite\(\)/);
assert.match(source, /i\.ytimg\.com\/vi\//);
assert.match(source, /target="_blank" rel="noopener noreferrer"/);
assert.match(source, /detail: \{ from: data\.from, content: data\.content, videoUrl: data\.videoUrl \|\| ''/);

console.log('OK — modo de vídeo recebido tem ações, persistência local, miniatura segura e origem identificada.');
