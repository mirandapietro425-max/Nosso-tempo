import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const html = read('../index.html');
const app = read('../js/app.js');
const css = read('../css/mural.css');
const sw = read('../sw.js');

assert.match(html, /<details class="mural-panel" id="mural-panel" open>/,
  'O Mural deve iniciar aberto e usar details para recolher sem desmontar conteúdo.');
assert.match(html, /<summary class="mural-summary">[\s\S]*id="sec-mural-title" role="heading" aria-level="2"/,
  'O cabeçalho clicável precisa conservar o título acessível da seção.');
assert.match(html, /id="mural-conteudo" class="mural-content"[\s\S]*id="mural-list" role="region"/,
  'O conteúdo e a lista do Mural precisam manter seus hooks e nome acessível.');
assert.match(html, /id="mural-photo-input" accept="image\/\*" hidden/,
  'A galeria deve usar um seletor de imagem separado.');
assert.match(html, /id="mural-camera-input" accept="image\/\*" capture="environment" hidden/,
  'A captura deve ser uma opção independente e solicitar a câmera traseira quando suportada.');
assert.match(html, /<button type="button" class="mural-photo-btn"[^>]*>\s*<span[^>]*>▧<\/span> Galeria/,
  'A interface deve oferecer uma ação explícita de Galeria.');
assert.match(html, /<button type="button" class="mural-photo-btn"[^>]*>\s*<span[^>]*>◎<\/span> Tirar foto/,
  'A interface deve oferecer uma ação explícita Tirar foto.');
assert.match(html, /id="mural-photo-status" class="mural-photo-status" role="status" aria-live="polite"/,
  'O status de preparação da imagem deve ser anunciado por leitores de tela.');
assert.match(html, /href="css\/mural\.css\?v=1"/,
  'A folha de estilo do Mural deve ser incluída na página.');

assert.match(app, /if \(msgs\.length === 0\) \{[\s\S]*class="mural-empty" role="status"/,
  'O estado vazio deve ter microcopy acessível.');
assert.match(app, /alt="Foto anexada ao recado de \$\{sanitizeHTML\(m\.author\)\}"/,
  'Fotos salvas devem ter texto alternativo contextual.');
assert.match(app, /aria-label="Remover recado de \$\{sanitizeHTML\(m\.author\)\}"/,
  'A remoção de cada recado deve ter um rótulo acessível.');
assert.match(app, /alt="Pré-visualização da foto anexada"/,
  'A foto selecionada deve ter texto alternativo no preview.');
assert.match(app, /class="mural-photo-remove" aria-label="Remover foto selecionada"/,
  'A remoção do preview deve ser identificável sem depender do ícone.');
assert.match(app, /if \(name !== 'Pietro' && name !== 'Emilly'\) return;/,
  'A seleção de autor deve aceitar somente os dois autores existentes.');
assert.match(app, /setAttribute\('aria-pressed', String\(name === 'Pietro'\)\)/,
  'A seleção de autor deve refletir o estado em aria-pressed.');
assert.match(app, /\['mural-photo-input', 'mural-camera-input'\]\.forEach/,
  'Galeria e câmera devem compartilhar o processamento atual de foto.');
assert.match(app, /this\.value = '';[\s\S]*if \(file\) void uploadMuralPhoto\(file\);/,
  'O seletor deve permitir escolher novamente o mesmo arquivo e usar o processador atual.');
assert.match(app, /optimizeImageFile\(file\)[\s\S]*fileToDataURL\(compressed, \{ maxBytes: 10 \* 1024 \* 1024 \}\)/,
  'As imagens devem continuar sendo otimizadas e limitadas antes da persistência local.');

assert.match(css, /\.mural-panel:not\(\[open\]\) \.mural-chevron/,
  'O indicador visual deve refletir o estado recolhido.');
assert.match(css, /\.mural-summary:focus-visible/,
  'O cabeçalho do acordeão deve ter foco visível.');
assert.match(css, /\.mural-photo-btn:focus-visible/,
  'Os botões de foto devem ter foco visível.');
assert.match(css, /@media \(max-width: 480px\)/,
  'O Mural deve adaptar suas ações a telas estreitas.');
assert.match(css, /@media \(prefers-reduced-motion: reduce\)/,
  'A animação do indicador deve respeitar movimento reduzido.');
assert.match(sw, /CACHE_VERSION = 'v125'/,
  'O cache precisa ser invalidado para o novo CSS.');
assert.match(sw, /'\/css\/mural\.css'/,
  'O Service Worker deve pré-cachear o CSS do Mural.');
assert.match(sw, /'\/css\/performance\.css'/,
  'O Service Worker deve pré-cachear o CSS de renderização gradual.');

console.log('OK — Mural recolhível, fotos/câmera, acessibilidade, otimização de imagens e cache verificados.');
