import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../js/app.js', import.meta.url), 'utf8');
const music = await readFile(new URL('../js/music.js', import.meta.url), 'utf8');
const serviceWorker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
const heavy = ['library', 'games', 'watchparty', 'museum', 'memory-album', 'retrospectiva', 'memory-of-day', 'event-unlock', 'emotional-state', 'living-moments', 'memory-anniversaries', 'time-capsule', 'date-passport', 'experience', 'companion/companion'];

for (const moduleName of heavy) {
  const staticImport = new RegExp(`import\\s+[^;]*from\\s+['"]\\./${moduleName.replace('/', '\\/')}\\.js['"]`);
  assert.equal(staticImport.test(app), false, `app.js não pode importar ${moduleName} estaticamente`);
  assert.match(app, new RegExp(`import\\(['"]\\./${moduleName.replace('/', '\\/')}\\.js['"]\\)`), `${moduleName} deve usar import() sob demanda`);
}
assert.match(app, /if \(!\('IntersectionObserver' in window\)\) \{ void loadFeature\(name\); return; \}/, 'sem IntersectionObserver, as funcionalidades sob demanda continuam carregando');
assert.match(app, /const deferredFeatures = new Map\(\)/, 'imports dinâmicos devem ser cacheados');
assert.match(app, /IntersectionObserver/, 'seções devem ser carregadas por viewport');
assert.match(app, /const featureLoadQueue = \[\]/, 'módulos adiados devem usar uma fila compartilhada');
assert.match(app, /featureLoadActive = true[\s\S]*pumpFeatureLoadQueue\(\)/, 'somente um módulo deve inicializar por vez');
assert.match(app, /priority = false/, 'o carregador deve aceitar prioridade por intenção do usuário');
assert.doesNotMatch(app, /const allStickers\s*=\s*Object\.values|new Image\(\)/,
  'figurinhas não devem ser baixadas e decodificadas em massa na entrada');
assert.doesNotMatch(app, /^\s*loadYTApi\(\);\s*$/m,
  'a API do YouTube deve esperar uma intenção de reprodução');
assert.match(music, /export function playTrack\(idx\)[\s\S]*?loadYTApi\(\);/,
  'a seleção de faixa deve carregar a API quando necessário');
assert.match(music, /export function playExternalTrack\(track\)[\s\S]*?loadYTApi\(\);/,
  'a reprodução de faixa externa deve carregar a API quando necessário');
assert.match(music, /export function togglePlayPause\(\)[\s\S]*?loadYTApi\(\);/,
  'o botão de reprodução deve carregar a API quando necessário');
for (const moduleName of heavy) {
  assert.doesNotMatch(serviceWorker, new RegExp(`['"]?/js/${moduleName.replace('/', '\\/')}\\.js`), `sw.js não pode pré-carregar ${moduleName}`);
}
console.log('lazy-loading-contract: ok');
