import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { shouldStartSosoFlight } from '../js/companion/jetpack-motion.js';

const transition = { areaId: 'estudos', previousAreaId: 'inicio' };

test('só inicia em uma troca real de área nos modos Normal e Suave', () => {
  assert.equal(shouldStartSosoFlight({ ...transition, motionMode: 'normal' }), true);
  assert.equal(shouldStartSosoFlight({ ...transition, motionMode: 'soft' }), true);
  assert.equal(shouldStartSosoFlight({ ...transition, previousAreaId: '' }), false);
  assert.equal(shouldStartSosoFlight({ ...transition, previousAreaId: 'estudos' }), false);
  assert.equal(shouldStartSosoFlight({ ...transition, areaId: '   ' }), false);
  assert.equal(shouldStartSosoFlight({ ...transition, motionMode: 'off' }), false);
  assert.equal(shouldStartSosoFlight({ ...transition, motionMode: 'unknown' }), false);
});

test('não inicia com movimento reduzido nem enquanto a Soso está ocupada', () => {
  assert.equal(shouldStartSosoFlight({ ...transition, prefersReducedMotion: true }), false);
  assert.equal(shouldStartSosoFlight({ ...transition, busy: true }), false);
  assert.equal(shouldStartSosoFlight({ ...transition, prefersReducedMotion: false, busy: false }), true);
});

test('integra o voo sem esconder o launcher, bloquear interação ou acessar rede/armazenamento', async () => {
  const [app, companion, css, helper] = await Promise.all([
    readFile(new URL('../js/app.js', import.meta.url), 'utf8'),
    readFile(new URL('../js/companion/companion.js', import.meta.url), 'utf8'),
    readFile(new URL('../css/companion.css', import.meta.url), 'utf8'),
    readFile(new URL('../js/companion/jetpack-motion.js', import.meta.url), 'utf8'),
  ]);

  assert.match(app, /if \(!next \|\| next === activeId\) return;/);
  assert.match(app, /new CustomEvent\('nt:active-area-change'/);
  assert.match(app, /areaId: next, previousAreaId: previousId/);
  assert.match(companion, /window\.addEventListener\('nt:active-area-change'/);
  assert.match(companion, /window\.addEventListener\('nt:motion-mode-change'/);
  assert.match(companion, /id="nt-companion-flight" aria-hidden="true" hidden/);
  assert.match(companion, /nt-companion-flight-pet">\$\{petSVG\(\)\}/);
  assert.match(css, /^\.nt-companion-launcher \{[\s\S]*?position: fixed;/m);
  assert.match(css, /#nt-companion-widget \.nt-companion-flight \{[^}]*pointer-events: none;/);
  assert.match(css, /\.nt-companion-flight\[data-motion="soft"\]/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.nt-companion-flight \{ display: none !important; \}/);
  assert.doesNotMatch(helper, /\b(?:fetch|XMLHttpRequest|localStorage|sessionStorage|setInterval)\b/);
});
