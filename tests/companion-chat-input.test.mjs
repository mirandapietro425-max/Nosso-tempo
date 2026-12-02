import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { shouldSubmitChatOnEnter } from '../js/companion/chat-input.js';
import { getCompanionViewportMetrics } from '../js/companion/panel-viewport.js';

const [companion, css, index, sw] = await Promise.all([
  readFile(new URL('../js/companion/companion.js', import.meta.url), 'utf8'),
  readFile(new URL('../css/companion.css', import.meta.url), 'utf8'),
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../sw.js', import.meta.url), 'utf8'),
]);

test('Enter envia, Shift+Enter mantém a quebra e IME não submete', () => {
  assert.equal(shouldSubmitChatOnEnter({ key: 'Enter' }), true);
  assert.equal(shouldSubmitChatOnEnter({ key: 'Enter', shiftKey: true }), false);
  assert.equal(shouldSubmitChatOnEnter({ key: 'Enter', isComposing: true }), false);
  assert.equal(shouldSubmitChatOnEnter({ key: 'Enter', keyCode: 229 }), false);
  assert.equal(shouldSubmitChatOnEnter({ key: 'a' }), false);
});

test('campo de conversa é multilinha e tem instrução acessível', () => {
  assert.match(companion, /<textarea id="nt-companion-input"[^>]+rows="2"[^>]+maxlength="500"/);
  assert.match(companion, /id="nt-companion-chat-hint"[^>]*>Enter envia · Shift\+Enter quebra linha/);
  assert.match(companion, /chatInput\.addEventListener\('keydown'[\s\S]*?shouldSubmitChatOnEnter\(event\)[\s\S]*?submitComposer\(\)/);
  assert.match(companion, /chatForm\.addEventListener\('submit'/);
});

test('diálogo mantém foco acessível e uma reabertura cancela o fechamento pendente', () => {
  assert.match(companion, /aria-controls="nt-companion-panel"/);
  assert.match(companion, /role="dialog" aria-modal="false" aria-labelledby="nt-companion-title"[^>]*tabindex="-1"/);
  const openPanel = companion.slice(companion.indexOf('function openPanel('), companion.indexOf('\nasync function restoreSavedVoiceOnGesture'));
  const focusIndex = openPanel.indexOf('launcher?.focus({ preventScroll: true });');
  const inertIndex = openPanel.indexOf('panel.inert = true;');
  const hideIndex = openPanel.indexOf("panel.setAttribute('aria-hidden', 'true');");
  assert.ok(focusIndex >= 0 && focusIndex < inertIndex && inertIndex < hideIndex, 'o foco deve sair do painel antes de inert/aria-hidden');
  assert.match(openPanel, /panel\.hidden = false;\s*panel\.inert = false;\s*panel\.setAttribute\('aria-hidden', 'false'\)/);
  assert.match(openPanel, /clearTimeout\(panelCloseTimer\);[\s\S]*?if \(isOpen\) return;[\s\S]*?panel\.hidden = true/);
  const escapeHandler = companion.slice(companion.indexOf("widget.addEventListener('keydown'"), companion.indexOf("const chatForm ="));
  assert.match(escapeHandler, /openPanel\(false\)/);
  assert.doesNotMatch(escapeHandler, /launcher\.focus/);
  assert.match(openPanel, /panelCloseTimer = window\.setTimeout\(finishClose, 180\)/);
});

test('viewport visual atualiza altura e deslocamento e o cache referencia CSS v7', () => {
  assert.match(companion, /window\.visualViewport\?\.addEventListener\('resize', updateVisualViewport/);
  assert.match(companion, /window\.visualViewport\?\.addEventListener\('scroll', updateVisualViewport/);
  assert.match(companion, /window\.addEventListener\('resize', updateVisualViewport/);
  assert.match(companion, /if \(!metrics \|\| !widget\) return/);
  assert.match(css, /@media \(max-width: 560px\)[\s\S]*?safe-area-inset-top[\s\S]*?safe-area-inset-bottom/);
  const baseStyles = css.slice(0, css.indexOf('@media (max-width: 560px)'));
  assert.match(baseStyles, /\.nt-companion-tabs button \{ min-height: 44px;/);
  assert.match(css, /\.nt-companion-composer button \{ flex: 0 0 44px; width: 44px; height: 44px;/);
  assert.match(index, /css\/companion\.css\?v=7/);
  assert.match(sw, /CACHE_VERSION = 'v118'/);
  assert.match(sw, /'\/css\/companion\.css'/);
});

test('métricas da visualViewport acompanham mudanças de altura e são opcionais', () => {
  assert.deepEqual(getCompanionViewportMetrics({ height: 844, offsetTop: 0 }), { height: '844px', bottom: '844px' });
  assert.deepEqual(getCompanionViewportMetrics({ height: 420.4, offsetTop: 12.2 }), { height: '420px', bottom: '433px' });
  assert.equal(getCompanionViewportMetrics(undefined), null);
});

test('textarea reduz, limita e restaura rolagem interna; animação respeita movimento reduzido', () => {
  assert.match(companion, /chatInput\.style\.height = 'auto';\s*const maxHeight = 128;\s*const contentHeight = chatInput\.scrollHeight/);
  assert.match(companion, /Math\.min\(Math\.max\(contentHeight, 64\), maxHeight\)/);
  assert.match(companion, /contentHeight > maxHeight \? 'auto' : 'hidden'/);
  assert.match(companion, /input\.style\.height = '';\s*input\.style\.overflowY = 'hidden'/);
  assert.match(css, /\.nt-companion-composer textarea \{[^}]*font-size: 1rem;/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.nt-companion-panel\[data-state="closing"\]/);
});
