import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const css = readFileSync(new URL('css/art-direction.css', root), 'utf8');
const html = readFileSync(new URL('index.html', root), 'utf8');
const sw = readFileSync(new URL('sw.js', root), 'utf8');

test('hero editorial preserva estados de movimento e contador responsivo', () => {
  assert.match(css, /\.hero::after\s*\{[^}]*pointer-events:\s*none/);
  assert.match(css, /\.anniv-card\s*\{[^}]*grid-template-areas:\s*"number label"/);
  assert.match(css, /@media \(max-width: 620px\)[\s\S]*?grid-template-areas:\s*"number"/);
  assert.match(css, /html\[data-motion="normal"\]/);
  assert.match(css, /html\[data-motion="soft"\][\s\S]*?animation-duration:\s*950ms/);
  assert.match(css, /html\[data-motion="off"\][\s\S]*?animation:\s*none\s*!important/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?animation:\s*none\s*!important/);
  assert.match(html, /css\/art-direction\.css\?v=20261211-a/);
  assert.match(sw, /CACHE_VERSION\s*=\s*'v125'/);
});
