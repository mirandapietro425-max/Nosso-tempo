import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const css = await readFile(new URL('../css/visual-refresh.css', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('Midnight Garden mantém tokens compartilhados e foco visível', () => {
  for (const token of [
    '--nt-night-950',
    '--nt-indigo-700',
    '--nt-lavender-300',
    '--nt-gold-300',
    '--nt-focus-ring',
  ]) assert.match(css, new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(css, /\.hero-cta:focus-visible/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(html, /css\/visual-refresh\.css\?v=2/);
});

test('superfícies visuais usam sombra discreta e não criam loop novo', () => {
  assert.match(css, /--nt-shadow-soft:\s*0 14px 38px/);
  assert.doesNotMatch(css, /animation:\s*[^;]+infinite[^;]*;[^}]*\.letter-card/);
});
