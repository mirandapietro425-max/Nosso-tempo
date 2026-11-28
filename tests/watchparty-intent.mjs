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

const ordinary = parseWatchInviteRequest('Soso, abre o Cinema em Dupla');
assert.equal(ordinary.isRequest, false);
console.log('OK — parser de Cinema em Dupla exige link explícito e reconhece pedidos naturais.');
