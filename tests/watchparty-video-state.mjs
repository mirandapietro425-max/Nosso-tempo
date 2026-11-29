import assert from 'node:assert/strict';
import {
  createVideoDraft,
  transitionVideoStatus,
  getVideoStatusLabel,
} from '../js/companion/watchparty-video-state.js';

const youtube = createVideoDraft({
  source: 'youtube',
  title: 'Astronomia',
  url: 'https://youtu.be/abc123',
});
assert.equal(youtube.mode, 'remote');
assert.equal(youtube.status, 'prepared');
assert.equal(getVideoStatusLabel(youtube), 'Prévia pronta para confirmação');
assert.equal(transitionVideoStatus(youtube, 'sent').status, 'sent');

const local = createVideoDraft({
  source: 'local',
  title: 'Vídeo do aparelho',
  fileName: 'domingo.mp4',
});
assert.equal(local.mode, 'local-only');
assert.equal(local.status, 'prepared');
const blocked = transitionVideoStatus(local, 'sent');
assert.equal(blocked.status, 'failed');
assert.equal(blocked.failure, 'local-only-not-syncable');
assert.match(getVideoStatusLabel(blocked), /não sincronizado/);

const gallery = createVideoDraft({ source: 'gallery', title: 'Memória da galeria' });
assert.equal(gallery.mode, 'local-only');
assert.equal(transitionVideoStatus(gallery, 'deferred').status, 'deferred');
assert.equal(transitionVideoStatus(gallery, 'invalid'), null);

console.log('OK — estados do vídeo distinguem prévia, envio remoto e mídia local sem sincronização falsa.');
