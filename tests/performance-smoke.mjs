import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const html = read('../index.html');
const css = read('../css/performance.css');
const sw = read('../sw.js');

assert.match(html, /href="css\/performance\.css\?v=1"/,
  'A página deve carregar a folha de renderização gradual.');

const uncommentedCss = css.replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...uncommentedCss.matchAll(/([^{}]+)\{([^{}]+)\}/g)]
  .filter(([, , body]) => /content-visibility\s*:\s*auto/.test(body));
const selectors = rules.map(([, selector]) => selector.trim());
assert.deepEqual(selectors, [
  '#sec-carta',
  'section[aria-labelledby="sec-timeline-title"]',
  'section[aria-labelledby="sec-stats-title"]',
  '#sec-fotos',
], 'Somente as quatro seções predominantemente estáticas devem ser adiadas.');
for (const [, selector, body] of rules) {
  assert.match(body, /contain-intrinsic-size\s*:\s*auto\s+\d+px/,
    `A seção ${selector.trim()} precisa reservar um tamanho estimado para reduzir saltos.`);
}
assert.doesNotMatch(css, /display\s*:\s*none|content-visibility\s*:\s*hidden/,
  'A otimização não pode ocultar nem desmontar conteúdo.');
assert.doesNotMatch(css, /#sec-mural|#sec-cinema|#sec-jogos|#sec-localizacao|#sec-biblioteca/,
  'Áreas interativas e componentes de mídia devem ficar fora da primeira rodada.');
assert.match(sw, /CACHE_VERSION\s*=\s*'v115'/,
  'O Service Worker deve invalidar os estilos anteriores.');
assert.match(sw, /'\/css\/performance\.css'/,
  'O novo CSS deve ser pré-cacheado pelo Service Worker.');
assert.match(sw, /'\/css\/family-areas\.css'[\s\S]*'\/js\/app\.js'/,
  'Os estilos públicos das áreas familiares devem entrar no pré-cache.');
assert.doesNotMatch(sw, /location-map-illustration-optimized\.webp|avatar-emilly-2d\.webp|avatar-pietro-2d\.webp/,
  'Imagens pessoais e ilustrativas seguem fora do pré-cache de mídia.');

console.log('OK — renderização gradual limitada a quatro seções estáticas, com DOM e estado preservados.');
