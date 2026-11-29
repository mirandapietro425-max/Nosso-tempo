import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canConfirmRemoteVideo,
  canSendConfirmedRemoteVideo,
  createLocalVideoDraft,
  isSupportedLocalVideoFile,
  videoDraftConfirmationToken,
} from '../js/companion/watchparty-video-selection.js';
import { transitionVideoStatus } from '../js/companion/watchparty-video-state.js';

const validFile = { name: 'clip.mp4', type: 'video/mp4', size: 1024 };
const remoteDraft = Object.freeze({ source: 'youtube', mode: 'remote', status: 'prepared', title: 'Noite', url: 'https://www.youtube.com/watch?v=abcdefghijk', fileName: '' });

test('aceita somente arquivo identificado como vídeo', () => {
  assert.equal(isSupportedLocalVideoFile(validFile), true);
  assert.equal(isSupportedLocalVideoFile({ name: 'document.pdf', type: 'application/pdf', size: 5 }), false);
  assert.equal(isSupportedLocalVideoFile(null), false);
  assert.equal(isSupportedLocalVideoFile({ name: 'unknown', type: '', size: 1 }), false);
});

test('cria prévia local com modo local-only e estado preparado', () => {
  const draft = createLocalVideoDraft(validFile);
  assert.equal(draft.source, 'local');
  assert.equal(draft.mode, 'local-only');
  assert.equal(draft.status, 'prepared');
  assert.equal(draft.fileName, 'clip.mp4');
  assert.equal(draft.url, '');
});

test('rejeita tipo de arquivo incompatível sem gerar rascunho', () => {
  assert.equal(createLocalVideoDraft({ name: 'not-video.txt', type: 'text/plain', size: 10 }), null);
});

test('rascunho local não pode ser marcado como enviado nem confirmado remotamente', () => {
  const draft = createLocalVideoDraft(validFile);
  const result = transitionVideoStatus(draft, 'sent');
  assert.equal(result.status, 'failed');
  assert.equal(result.failure, 'local-only-not-syncable');
  assert.equal(canConfirmRemoteVideo(draft, videoDraftConfirmationToken(draft)), false);
});

test('confirma somente o mesmo rascunho remoto YouTube que foi apresentado', () => {
  const token = videoDraftConfirmationToken(remoteDraft);
  assert.equal(canConfirmRemoteVideo(remoteDraft, token), true);
  assert.equal(canConfirmRemoteVideo({ ...remoteDraft, url: 'https://www.youtube.com/watch?v=zzzzzzzzzzz' }, token), false);
  assert.equal(canConfirmRemoteVideo({ ...remoteDraft, title: 'Outro título' }, token), false);
  assert.equal(canConfirmRemoteVideo({ ...remoteDraft, status: 'sent' }, token), false);
  assert.equal(canConfirmRemoteVideo(remoteDraft, ''), false);
});

test('envio remoto exige token e destinatário que correspondem à prévia', () => {
  const token = videoDraftConfirmationToken(remoteDraft);
  const confirmation = {
    token,
    expectedToken: token,
    recipient: 'Emilly',
    previewRecipient: 'Emilly',
  };

  assert.equal(canSendConfirmedRemoteVideo(remoteDraft, confirmation), true);
  assert.equal(canSendConfirmedRemoteVideo(remoteDraft, { ...confirmation, recipient: 'Pietro' }), false);
  assert.equal(canSendConfirmedRemoteVideo(remoteDraft, { ...confirmation, expectedToken: 'stale-token' }), false);
  assert.equal(canSendConfirmedRemoteVideo(createLocalVideoDraft(validFile), confirmation), false);
});
