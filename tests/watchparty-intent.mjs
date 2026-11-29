import assert from 'node:assert/strict';
import { parseWatchInviteRequest } from '../js/companion/watchparty-intent.js';

const withUrl = parseWatchInviteRequest('Soso, chama a Emilly e bota a gente neste vídeo https://youtu.be/abc123 ao mesmo tempo');
assert.equal(withUrl.isRequest, true);
assert.equal(withUrl.needsLink, false);
assert.equal(withUrl.youtubeUrl, 'https://youtu.be/abc123');
assert.equal(withUrl.title, 'Vídeo do YouTube');

const withoutUrl = parseWatchInviteRequest('Soso, procura um vídeo de astronomia e chama a Emily para assistir comigo');
assert.equal(withoutUrl.isRequest, true);
assert.equal(withoutUrl.needsLink, true);
assert.equal(withoutUrl.youtubeUrl, '');
assert.match(withoutUrl.title, /astronomia/);

const colloquialWithoutUrl = parseWatchInviteRequest('Soso, bote tal vídeo para a Emily');
assert.equal(colloquialWithoutUrl.isRequest, true);
assert.equal(colloquialWithoutUrl.needsLink, true);
assert.equal(colloquialWithoutUrl.youtubeUrl, '');

const colloquialWithUrl = parseWatchInviteRequest('bote este vídeo para a Emily https://www.youtube.com/watch?v=abc123');
assert.equal(colloquialWithUrl.isRequest, true);
assert.equal(colloquialWithUrl.needsLink, false);
assert.equal(colloquialWithUrl.youtubeUrl, 'https://www.youtube.com/watch?v=abc123');
assert.equal(colloquialWithUrl.kind, 'invite');
assert.equal(colloquialWithUrl.recipient, 'emilly');

const received = parseWatchInviteRequest('mostre o vídeo que o Pietro mandou');
assert.equal(received.isRequest, false);
assert.equal(received.isReceivedRequest, true);
assert.equal(received.kind, 'received');
assert.equal(received.sender, 'pietro');

const referenced = parseWatchInviteRequest('bote este vídeo de astronomia para a Emily');
assert.equal(referenced.reference, 'astronomia');

const ordinary = parseWatchInviteRequest('Soso, abre o Cinema em Dupla');
assert.equal(ordinary.isRequest, false);
console.log('OK — parser de Cinema em Dupla exige link explícito e reconhece pedidos naturais.');
