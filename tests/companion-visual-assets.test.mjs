import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, stat } from 'node:fs/promises';

const [companion, css, sw] = await Promise.all([
  readFile(new URL('../js/companion/companion.js', import.meta.url), 'utf8'),
  readFile(new URL('../css/companion.css', import.meta.url), 'utf8'),
  readFile(new URL('../sw.js', import.meta.url), 'utf8'),
]);

const assetPaths = [
  new URL('../assets/soso-avatar-soft.png', import.meta.url),
  new URL('../assets/interactive-kitten-resting.png', import.meta.url),
  new URL('../assets/soso-welcome-morning.webp', import.meta.url),
];

for (const path of assetPaths) {
  const info = await stat(path);
  assert.ok(info.size > 0, `${path.pathname} deve existir e não ser vazio`);
}

test('avatar e gatinho são integrados sem substituir a semântica dos controles', () => {
  assert.match(companion, /sosoAvatarImage\(\)/);
  assert.match(companion, /src="\.\/assets\/soso-avatar-soft\.png"/);
  assert.match(companion, /data-action="pet"><span class="nt-companion-action-icon"/);
  assert.match(companion, /src="\.\/assets\/interactive-kitten-resting\.png"/);
  assert.match(companion, /alt=""/);
});

test('assets têm estilo contido e não criam movimento decorativo', () => {
  assert.match(css, /\.nt-companion-avatar-image,[\s\S]*?\.nt-companion-launcher-pet img/);
  assert.match(css, /\.nt-companion-kitten-image[^}]*object-fit: contain/);
  assert.match(css, /\.nt-soso-welcome-art\s*\{[^}]*object-fit: contain/);
  assert.doesNotMatch(css, /nt-companion-kitten-image[^}]*animation:/);
});

test('a vinheta só é criada para a boas-vindas e permanece decorativa', () => {
  assert.match(companion, /shouldShowSosoWelcomeArt\(chatMessages\)/);
  assert.match(companion, /welcomeArt\.src = '\.\/assets\/soso-welcome-morning\.webp'/);
  assert.match(companion, /welcomeArt\.alt = ''/);
});

test('Service Worker mantém os assets visuais na versão atual de cache', () => {
  assert.match(sw, /CACHE_VERSION = 'v120'/);
  assert.match(sw, /'\/js\/companion\/welcome-art-state\.js'/);
  assert.match(sw, /'\/assets\/soso-avatar-soft\.png'/);
  assert.match(sw, /'\/assets\/interactive-kitten-resting\.png'/);
  assert.match(sw, /'\/assets\/soso-welcome-morning\.webp'/);
});
