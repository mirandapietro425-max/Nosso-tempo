import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { containsExternalLink, makeInviteConfirmationText, makeLinkConfirmationText, makePhotoConfirmationText } from '../js/watchparty-confirmation.js';

assert.equal(containsExternalLink('Olha https://youtu.be/abcdefghijk'), true);
assert.equal(containsExternalLink('texto sem link'), false);
assert.match(makeInviteConfirmationText({ recipient: 'Emilly', title: 'Vídeo', url: 'https://youtu.be/abcdefghijk' }), /Emilly[\s\S]*Vídeo[\s\S]*https:\/\/youtu\.be/);
assert.match(makeLinkConfirmationText({ recipient: 'Emilly', message: 'https://exemplo.test' }), /Enviar esta mensagem com link para Emilly/);
assert.match(makePhotoConfirmationText({ recipient: 'Emilly', fileName: 'lembranca.png', sizeBytes: 2048 }), /lembranca\.png \(2 KB\)/);

const watchparty = readFileSync(new URL('../js/watchparty.js', import.meta.url), 'utf8');
const inviteStart = watchparty.indexOf('async function _sendInvite(');
const invite = watchparty.slice(inviteStart, watchparty.indexOf('function _listenForInvite()'));
const inviteWrite = invite.indexOf('await setDoc(');
assert.ok(inviteStart >= 0 && inviteWrite >= 0, 'a função de convite e sua gravação devem existir');
assert.ok(invite.indexOf('_confirmRemoteSend(') >= 0 && invite.indexOf('_confirmRemoteSend(') < inviteWrite, 'convite sem vídeo só pode gravar depois da confirmação');
assert.ok(invite.indexOf('canSendConfirmedRemoteVideo(') >= 0 && invite.indexOf('canSendConfirmedRemoteVideo(') < inviteWrite, 'convite com vídeo exige confirmar exatamente a prévia e destinatário mostrados');
assert.ok(invite.indexOf("pendingVideo?.mode === 'local-only'") >= 0 && invite.indexOf("pendingVideo?.mode === 'local-only'") < inviteWrite, 'vídeo local deve ser bloqueado antes de qualquer gravação remota');
const sendMessage = watchparty.slice(watchparty.indexOf('async function _sendMessage()'), watchparty.indexOf('async function _sendReaction('));
assert.ok(sendMessage.indexOf('_confirmRemoteSend(') >= 0 && sendMessage.indexOf('_confirmRemoteSend(') < sendMessage.indexOf('await updateDoc('), 'link no chat só pode gravar depois da confirmação');
const photo = watchparty.slice(watchparty.indexOf('async function _handlePhotoUpload('), watchparty.indexOf('function _renderMessages('));
assert.ok(photo.indexOf('_confirmRemoteSend(') >= 0 && photo.indexOf('_confirmRemoteSend(') < photo.indexOf('await updateDoc('), 'foto só pode gravar depois da confirmação');
assert.ok(!watchparty.includes('_openCinemaItem') && !watchparty.includes('_cinemaSwitchEp') && !watchparty.includes('_cinemaSelectServer'), 'não deve haver hooks para o catálogo/players antigos');

for (const legacyPath of ['../js/cinema.js', '../js/cinema', '../js/progress.js', '../css/cinema.css']) {
  assert.equal(existsSync(new URL(legacyPath, import.meta.url)), false, `o módulo legado ${legacyPath} deve estar removido`);
}
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const config = readFileSync(new URL('../js/config.js', import.meta.url), 'utf8');
const activeArtStyles = readFileSync(new URL('../css/study-hub.css', import.meta.url), 'utf8');
assert.match(html, /<section id="sec-dueto"/, 'o Cinema em Dupla atual deve permanecer no site');
assert.doesNotMatch(config, /TMDB_KEY|PLAYLT_API/, 'credenciais e endpoints de catálogo não devem permanecer na configuração ativa');
assert.match(activeArtStyles, /#sec-dueto \.cinema-art/, 'os estilos da arte atual devem permanecer na folha ativa');

const album = readFileSync(new URL('../js/memory-album.js', import.meta.url), 'utf8');
const addPhoto = album.slice(album.indexOf('async function addPhoto('), album.indexOf('function exportAlbum('));
assert.ok(addPhoto.indexOf('window.confirm(') >= 0 && addPhoto.indexOf('window.confirm(') < addPhoto.indexOf('await persist('), 'foto do álbum compartilhado exige confirmação antes de salvar');
console.log('OK — mensagens com link, fotos e convites exigem confirmação; nenhum fluxo externo foi executado.');
