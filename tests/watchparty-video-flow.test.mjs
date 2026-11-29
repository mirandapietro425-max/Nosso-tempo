import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const watch = readFileSync(new URL('../js/watchparty.js', import.meta.url), 'utf8');
const companion = readFileSync(new URL('../js/companion/companion.js', import.meta.url), 'utf8');

const inviteStart = watch.indexOf('window._wpInviteVideo =');
const inviteEnd = watch.indexOf('window._wpAccept =', inviteStart);
const inviteBridge = watch.slice(inviteStart, inviteEnd);
const sendStart = watch.indexOf('async function _sendInvite(');
const sendEnd = watch.indexOf('function _listenForInvite()', sendStart);
const sendInvite = watch.slice(sendStart, sendEnd);
const clearStart = watch.indexOf('function _clearVideoPreview()');
const clearEnd = watch.indexOf('function _renderVideoPreview(', clearStart);
const clearPreview = watch.slice(clearStart, clearEnd);

 test('Soso abre a prévia primeiro e avisa que nada foi enviado até confirmar', () => {
  assert.ok(inviteStart >= 0 && inviteEnd > inviteStart);
  assert.match(inviteBridge, /return _showVideoPreview\(/);
  assert.doesNotMatch(inviteBridge, /_sendInvite\s*\(/);
  assert.match(companion, /result === 'prepared'[\s\S]*Ainda não enviei o convite nem o link/);
  assert.match(watch, /Confirmar e enviar convite/);
});

test('a seleção local é reproduzível localmente e bloqueada antes da gravação remota', () => {
  assert.match(watch, /type="file" accept="video\/\*"/);
  assert.match(watch, /controls playsinline preload="metadata"/);
  assert.match(watch, /Somente neste aparelho\. O arquivo não será enviado nem sincronizado\./);
  const localGuard = sendInvite.indexOf("pendingVideo?.mode === 'local-only'");
  const remoteGuard = sendInvite.indexOf('canSendConfirmedRemoteVideo(');
  const firstRemoteWrite = sendInvite.indexOf('await setDoc(');
  assert.ok(localGuard >= 0 && localGuard < firstRemoteWrite);
  assert.ok(remoteGuard >= 0 && remoteGuard < firstRemoteWrite);
});

test('troca/cancelamento remove o src e revoga a URL temporária; fechar painel também limpa', () => {
  assert.match(clearPreview, /player\.removeAttribute\('src'\)/);
  assert.match(clearPreview, /_releaseLocalVideoObjectUrl\(\)/);
  assert.match(watch, /function _closePanel\(\) \{[\s\S]*?_clearVideoPreview\(\)/);
  assert.match(watch, /beforeunload[\s\S]*?_releaseLocalVideoObjectUrl\(\)/);
});
