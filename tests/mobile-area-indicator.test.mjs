import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('mobile-area-indicator é único e contém o span esperado pelo seletor', () => {
  const idOccurrences = html.match(/\bid\s*=\s*(['"])mobile-area-indicator\1/g) ?? [];
  assert.equal(idOccurrences.length, 1, 'mobile-area-indicator deve aparecer em exatamente um atributo id');

  const indicator = html.match(/<div\b(?=[^>]*\bid="mobile-area-indicator")[^>]*>([\s\S]*?)<\/div>/);
  assert.ok(indicator, 'deve haver uma div com id mobile-area-indicator');
  assert.match(indicator[0], /\bclass="[^"]*\bmobile-area-indicator\b[^"]*"/, 'a div deve manter a classe do indicador');
  assert.match(indicator[0], /\baria-live="polite"/, 'a div deve manter aria-live polite');
  assert.match(indicator[1], /^\s*Área:\s*<span>Início<\/span>\s*$/, 'a div deve conter o span esperado por #mobile-area-indicator span');
});
