/* ═══════════════════════════════════════════════════════════
   PIETRO & EMILLY — watchparty.js
   Cinema em Dupla 🎬💕
   · Convites remotos somente após confirmação explícita
   · Chat com emojis, fotos e reações
   · Player opcional para links do YouTube escolhidos pelo usuário
   · Cinema em Dupla permanece separado dos catálogos/player antigos
   ═══════════════════════════════════════════════════════════ */

import { doc, setDoc, getDoc, onSnapshot, updateDoc, deleteDoc, arrayUnion, enableWatchPartyNotifications } from './watchparty-remote.js';

import { optimizeImageFile, fileToDataURL } from './local-media.js';
import { containsExternalLink, makeInviteConfirmationText, makeLinkConfirmationText, makePhotoConfirmationText } from './watchparty-confirmation.js';
import { createVideoDraft, transitionVideoStatus, getVideoStatusLabel } from './companion/watchparty-video-state.js';

/* ────────────────────────────────────────────
   ESTADO GLOBAL
──────────────────────────────────────────── */
let _db          = null;
let _wpDoc       = null;       // doc('watchparty', 'session')
let _notifDoc    = null;       // doc('watchparty', 'invite')
let _unsub       = null;       // onSnapshot da sessão
let _unsubNotif  = null;       // onSnapshot do convite
let _listenForInvitePending = false; // BUG-H6: evita dois setTimeout em paralelo
let _myName      = null;       // 'pietro' | 'emilly'
let _rtcPeer     = null;       // RTCPeerConnection
let _localStream = null;       // getUserMedia stream
let _chatInput   = null;       // ref ao input
let _emojiOpen          = false;
let _camOn              = false;
let _micOn              = false;
let _isHost             = false;
let _sessionId          = null;
let _inviteDismissTimer = null;  // FIX BUG-5: timer como variável de módulo (não como prop de função)
let _lastKnownStatus   = null;  // BUG-W1/W3 FIX: rastreia transição de status (evita msg "entrou" repetida)
let _lastReactionTs    = 0;     // BUG-W2 FIX: rastreia timestamp da última reação (evita floating loop)
let _lastSyncTs        = 0;     // rastreia timestamp do último videoSync processado
let _pendingVideo = null;
let _ytPlayer = null;
let _ytReadyPromise = null;
let _ytSyncTimer = null;
let _ytLastState = null;
let _pendingYtState = null;

const EMOJIS_CINEMA = [
  '😂','😭','😱','🥹','❤️','💙','💗','🔥','👏','😍',
  '🤣','😤','😮','🥰','💀','✨','👀','🎬','🍿','💕',
  '😴','🤩','😢','🤔','👌','💯','🫶','❗','🎭','🌟',
];

/* ────────────────────────────────────────────
   INIT — chamado em app.js passando db e nome
──────────────────────────────────────────── */
export function initWatchParty(_localDb, _legacyName) {
  _db = { kind: 'remote-watchparty' };
  _injectStyles();
  _injectHTML();
  _wpDoc = doc(_db, 'watchparty', 'session');
  _notifDoc = doc(_db, 'watchparty', 'invite');

  window._wpOpen = _openPanel;
  window._wpClose = _closePanel;
  window._wpInvite = _sendInvite;
  window._wpInviteVideo = async ({ url, title } = {}) => {
    const parsed = parseYouTubeVideo(url);
    if (parsed && title) parsed.title = String(title).slice(0, 120);
    if (!parsed) { window.showToast?.('Cole um link válido de vídeo do YouTube.'); return; }
    _pendingVideo = createVideoDraft({ source: 'youtube', url: parsed.url, title: parsed.title });
    return await _sendInvite();
  };
  window._wpAccept = _acceptInvite;
  window._wpDecline = _declineInvite;
  window._wpDefer = _deferInvite;
  window._wpSendMsg = _sendMessage;
  window._wpSendReaction = _sendReaction;
  window._wpToggleCam = _toggleCam;
  window._wpToggleMic = _toggleMic;
  window._wpToggleEmoji = _toggleEmojiPicker;
  window._wpSendPhoto = _triggerPhotoUpload;
  window._wpEndSession = _endSession;
  window._wpIsInSession = () => !!_sessionId;

  document.getElementById('wp-push-enable')?.addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await enableWatchPartyNotifications();
      button.textContent = '✓';
      window.showToast?.('Avisos de convite ativados neste aparelho.');
    } catch (error) { window.showToast?.(error.message || 'Não consegui ativar as notificações.'); }
    finally { button.disabled = false; }
  });

  window.addEventListener('message', event => {
    if (event.data?.type === 'WATCHPARTY_INVITE_OPEN') _openPanel();
  });
  window.addEventListener('beforeunload', () => {
    _localStream?.getTracks().forEach(track => track.stop());
    _unsub?.();
    _unsubNotif?.();
    clearInterval(_ytSyncTimer);
  });

  fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' })
    .then(response => { if (!response.ok) throw new Error('Entre na sua conta para usar o Cinema em Dupla.'); return response.json(); })
    .then(({ user }) => {
      if (!['pietro', 'emilly'].includes(user?.id)) throw new Error('Conta não autorizada para o Cinema em Dupla.');
      _myName = user.id;
      _restoreDeferredInvite();
      _listenForInvite();
      if ('Notification' in window && Notification.permission === 'granted') enableWatchPartyNotifications().catch(() => {});
      if (new URLSearchParams(location.search).get('watchparty') === '1') _openPanel();
    })
    .catch(error => {
      console.warn('[WatchParty] Sessão indisponível:', error.message);
      const hint = document.getElementById('wp-waiting-hint');
      if (hint) hint.textContent = 'Entre na sua conta para chamar a outra pessoa.';
    });

}

function _injectHTML() {
  // Notificação de convite (aparece para quem NÃO iniciou)
  const notif = document.createElement('div');
  notif.id = 'wp-notif';
  notif.className = 'wp-notif';
  notif.innerHTML = `
    <div class="wp-notif-inner" role="status" aria-live="polite">
      <div class="wp-notif-icon" aria-hidden="true">🎬</div>
      <div class="wp-notif-text">
        <div class="wp-notif-title" id="wp-notif-title">Convite de Cinema</div>
        <div class="wp-notif-sub" id="wp-notif-sub">quer assistir juntos!</div>
      </div>
      <div class="wp-notif-actions">
        <button class="wp-btn wp-btn--accept" onclick="window._wpAccept()">Entrar 💕</button>
        <button class="wp-btn wp-btn--decline" onclick="window._wpDefer()">Ver depois</button>
      </div>
    </div>
  `;
  document.body.appendChild(notif);

  // Painel principal do watch party
  const panel = document.createElement('div');
  panel.id = 'wp-panel';
  panel.className = 'wp-panel';
  panel.innerHTML = `
    <div class="wp-panel-header">
      <div class="wp-panel-title">
        <span class="wp-panel-icon">🎬</span>
        <span>Cinema em Dupla</span>
        <span class="wp-status-dot" id="wp-status-dot"></span>
      </div>
      <div class="wp-panel-actions">
        <button class="wp-icon-btn" id="wp-push-enable" title="Ativar notificações de convites" aria-label="Ativar notificações">🔔</button>
        <button class="wp-icon-btn wp-icon-btn--danger" onclick="window._wpEndSession()" title="Encerrar sessão">🗑️</button>
        <button class="wp-icon-btn wp-icon-btn--close" onclick="window._wpClose()" title="Minimizar">✕</button>
      </div>
    </div>

    <section class="wp-received-video" id="wp-received-video" hidden aria-labelledby="wp-received-video-title">
      <div class="wp-received-video-kicker">📨 Vídeo que chegou para você</div>
      <div class="wp-received-video-main">
        <img id="wp-received-video-thumb" class="wp-received-video-thumb" alt="Prévia do vídeo recebido" hidden>
        <div class="wp-received-video-copy">
          <strong id="wp-received-video-title">Vídeo recebido</strong>
          <span id="wp-received-video-from">Enviado por alguém especial</span>
        </div>
      </div>
      <div class="wp-received-video-actions">
        <button class="wp-btn wp-btn--accept" type="button" onclick="window._wpAccept()">Entrar</button>
        <button class="wp-btn wp-btn--decline" type="button" onclick="window._wpDefer()">Ver depois</button>
        <button class="wp-btn wp-btn--decline" type="button" onclick="window._wpDecline()">Recusar</button>
        <a class="wp-btn wp-btn--youtube" id="wp-received-video-youtube" target="_blank" rel="noopener noreferrer" hidden>Abrir no YouTube</a>
      </div>
    </section>

    <div id="wp-shared-player" class="wp-shared-player" hidden>
      <div class="wp-shared-player-title" id="wp-shared-player-title">Assistindo juntos</div>
      <div id="wp-shared-iframe" aria-label="Player do YouTube compartilhado"></div>
    </div>

    <!-- Vídeos -->
    <div class="wp-videos hidden" id="wp-videos">
      <div class="wp-video-wrap wp-video-mine" id="wp-video-mine-wrap">
        <video id="wp-video-mine" autoplay muted playsinline></video>
        <div class="wp-video-label" id="wp-video-mine-label">Você</div>
      </div>
      <div class="wp-video-wrap wp-video-other" id="wp-video-other-wrap">
        <video id="wp-video-other" autoplay playsinline></video>
        <div class="wp-video-label" id="wp-video-other-label">Parceiro(a)</div>
      </div>
    </div>

    <!-- Reações flutuantes (renderizadas acima do player) -->
    <div class="wp-reactions-bar" id="wp-reactions-bar">
      ${EMOJIS_CINEMA.slice(0,8).map(e =>
        `<button class="wp-reaction-quick" onclick="window._wpSendReaction('${e}')">${e}</button>`
      ).join('')}
    </div>

    <!-- Chat -->
    <div class="wp-chat" id="wp-chat"></div>

    <!-- Input area -->
    <div class="wp-input-area">
      <div class="wp-emoji-picker" id="wp-emoji-picker">
        ${EMOJIS_CINEMA.map(e =>
          `<button class="wp-emoji-opt" onclick="window._wpInsertEmoji('${e}')">${e}</button>`
        ).join('')}
      </div>
      <div class="wp-input-row">
        <button class="wp-icon-btn wp-icon-btn--sm" onclick="window._wpToggleEmoji()" id="wp-emoji-btn">😊</button>
        <input
          type="text"
          id="wp-chat-input"
          class="wp-chat-input"
          placeholder="Escreva algo… 💬"
          maxlength="300"
          onkeydown="if(event.key==='Enter'){event.preventDefault();window._wpSendMsg();}"
        >
        <button class="wp-icon-btn wp-icon-btn--sm" onclick="window._wpSendPhoto()">📸</button>
        <button class="wp-send-btn" onclick="window._wpSendMsg()">▶</button>
      </div>
    </div>

    <!-- Input de foto oculto -->
    <input type="file" id="wp-photo-input" accept="image/*" style="display:none"
      onchange="window._wpHandlePhoto(this)">

    <!-- Convite inicial (quando não há parceiro) -->
    <div class="wp-waiting" id="wp-waiting">
      <div class="wp-waiting-icon">💌</div>
      <div class="wp-waiting-title">Chamar a Emilly?</div>
      <div class="wp-waiting-sub" id="wp-waiting-sub">Manda um convite para assistir juntos!</div>
      <button class="wp-btn wp-btn--primary wp-btn--lg" id="wp-invite-action-btn" onclick="window._wpInvite()">
        Convidar agora 💕
      </button>
      <div class="wp-waiting-hint" id="wp-waiting-hint"></div>
      <label for="wp-video-url" class="wp-video-link-label">Ou cole um link do YouTube para assistir juntos</label>
      <input id="wp-video-url" class="wp-chat-input" type="url" inputmode="url" placeholder="https://youtu.be/..." maxlength="500">
      <button class="wp-btn wp-btn--primary" id="wp-video-invite" type="button">Convidar para ver este vídeo 🎬</button>
    </div>
  `;
  document.body.appendChild(panel);

  _chatInput = document.getElementById('wp-chat-input');
  document.getElementById('wp-video-invite')?.addEventListener('click', () => {
    const url = document.getElementById('wp-video-url')?.value || '';
    window._wpInviteVideo?.({ url });
  });

  // Handler de foto
  window._wpHandlePhoto = _handlePhotoUpload;
  window._wpInsertEmoji = (e) => {
    if (_chatInput) { _chatInput.value += e; _chatInput.focus(); }
  };
}

function _injectStyles() {
  const s = document.createElement('style');
  s.id = 'wp-styles';
  s.textContent = `
/* ══ NOTIFICAÇÃO DE CONVITE ══ */
.wp-notif {
  position: fixed; bottom: -200px; left: 50%; transform: translateX(-50%);
  width: min(420px, 92vw); z-index: 10500;
  transition: bottom 0.45s cubic-bezier(0.32, 1.2, 0.5, 1);
  pointer-events: none;
}
.wp-notif.show { bottom: 90px; pointer-events: all; }
.wp-notif-inner {
  background: linear-gradient(135deg, #1a0510, #2d0a1a);
  border: 1px solid rgba(232,83,111,0.35);
  border-radius: 20px; padding: 14px 16px;
  display: flex; align-items: center; gap: 12px;
  box-shadow: 0 16px 48px rgba(0,0,0,0.5), 0 0 0 1px rgba(232,83,111,0.15);
  backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
}
.wp-notif-icon { font-size: 2rem; flex-shrink: 0; animation: wpPulse 1.5s infinite; }
@keyframes wpPulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.15)} }
.wp-notif-text { flex: 1; min-width: 0; }
.wp-notif-title { color: white; font-family: 'DM Sans', sans-serif; font-weight: 700; font-size: 0.88rem; }
.wp-notif-sub { color: rgba(255,255,255,0.6); font-size: 0.75rem; margin-top: 1px; }
.wp-notif-actions { display: flex; gap: 6px; flex-shrink: 0; }

/* ══ BOTÕES GERAIS ══ */
.wp-btn {
  border: none; border-radius: 20px; cursor: pointer;
  font-family: 'DM Sans', sans-serif; font-weight: 700;
  font-size: 0.78rem; padding: 7px 14px; transition: all 0.15s;
  white-space: nowrap;
}
.wp-btn:active { transform: scale(0.95); }
.wp-btn--accept { background: linear-gradient(135deg, #e8536f, #c73a57); color: white; box-shadow: 0 3px 12px rgba(232,83,111,0.4); }
.wp-btn--decline { background: rgba(255,255,255,0.1); color: rgba(255,255,255,0.7); }
.wp-btn--youtube { display: inline-flex; align-items: center; text-decoration: none; background: rgba(255,255,255,0.1); color: rgba(255,255,255,0.82); }
.wp-btn--primary { background: linear-gradient(135deg, #e8536f, #590d22); color: white; box-shadow: 0 4px 20px rgba(232,83,111,0.4); }
.wp-btn--lg { padding: 12px 28px; font-size: 0.9rem; border-radius: 50px; }

/* ══ PAINEL PRINCIPAL ══ */
.wp-panel {
  position: fixed;
  bottom: 0; right: 0;
  width: min(360px, 100vw);
  height: min(580px, 85vh);
  background: linear-gradient(180deg, #120408 0%, #1c0810 40%, #120408 100%);
  border: 1px solid rgba(232,83,111,0.2);
  border-radius: 24px 24px 0 0;
  display: flex; flex-direction: column;
  z-index: 10400;
  transform: translateY(110%);
  visibility: hidden;
  pointer-events: none;
  transition: transform 0.4s cubic-bezier(0.32, 1.2, 0.5, 1), visibility 0s linear 0.4s;
  box-shadow: -8px -8px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(232,83,111,0.1);
  overflow: hidden;
}
@media (min-width: 600px) {
  .wp-panel {
    right: 16px; bottom: 16px;
    border-radius: 24px;
    height: min(560px, 85vh);
  }
}
.wp-panel.open { transform: translateY(0); visibility: visible; pointer-events: all; transition: transform 0.4s cubic-bezier(0.32, 1.2, 0.5, 1), visibility 0s linear 0s; }
.wp-received-video { margin: 10px 12px 0; padding: 12px; border: 1px solid rgba(232,83,111,.28); border-radius: 18px; background: linear-gradient(145deg, rgba(232,83,111,.16), rgba(255,255,255,.04)); flex-shrink: 0; }
.wp-received-video-kicker { color: #f6b6c3; font-size: .68rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
.wp-received-video-main { display: flex; gap: 10px; align-items: center; margin-top: 8px; min-width: 0; }
.wp-received-video-thumb { width: 84px; height: 52px; object-fit: cover; border-radius: 9px; background: #2a0b17; }
.wp-received-video-copy { display: grid; gap: 3px; min-width: 0; }
.wp-received-video-copy strong { overflow: hidden; color: white; font-size: .83rem; text-overflow: ellipsis; white-space: nowrap; }
.wp-received-video-copy span { color: rgba(255,255,255,.58); font-size: .7rem; }
.wp-received-video-actions { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 10px; }
.wp-received-video-actions .wp-btn { padding: 6px 9px; font-size: .68rem; }
@media (max-width: 420px) {
  .wp-received-video-actions .wp-btn { flex: 1 1 calc(50% - 5px); justify-content: center; text-align: center; }
  .wp-notif-actions { flex-wrap: wrap; justify-content: flex-end; }
}

/* ── Header ── */
.wp-panel-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 14px 10px;
  border-bottom: 1px solid rgba(232,83,111,0.12);
  background: rgba(0,0,0,0.3); flex-shrink: 0;
}
.wp-panel-title {
  display: flex; align-items: center; gap: 7px;
  font-family: 'DM Sans', sans-serif; font-weight: 700;
  color: white; font-size: 0.88rem; letter-spacing: 0.02em;
}
.wp-panel-icon { font-size: 1rem; }
.wp-status-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: rgba(255,255,255,0.2);
  transition: background 0.3s;
}
.wp-status-dot.connected { background: #4ade80; box-shadow: 0 0 8px rgba(74,222,128,0.6); animation: wpBlink 2s infinite; }
.wp-status-dot.waiting   { background: #fbbf24; box-shadow: 0 0 8px rgba(251,191,36,0.6); animation: wpBlink 1s infinite; }
@keyframes wpBlink { 0%,100%{opacity:1} 50%{opacity:0.4} }
.wp-panel-actions { display: flex; gap: 6px; }
.wp-icon-btn {
  background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.1);
  color: white; border-radius: 10px; width: 32px; height: 32px;
  cursor: pointer; font-size: 0.85rem; display: flex; align-items: center; justify-content: center;
  transition: all 0.15s; flex-shrink: 0;
}
.wp-icon-btn:active { transform: scale(0.9); }
.wp-icon-btn.active { background: rgba(232,83,111,0.3); border-color: rgba(232,83,111,0.5); }
.wp-icon-btn.muted  { background: rgba(255,100,100,0.2); border-color: rgba(255,100,100,0.4); }
.wp-icon-btn--danger { background: rgba(220,38,38,0.15); border-color: rgba(220,38,38,0.3); }
.wp-icon-btn--danger:hover { background: rgba(220,38,38,0.35); }
.wp-icon-btn--close { background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.15); }
.wp-icon-btn--close:hover { background: rgba(255,255,255,0.2); }
.wp-icon-btn--sm { width: 30px; height: 30px; font-size: 0.8rem; }

/* ── Vídeos ── */
.wp-videos {
  display: flex; gap: 6px; padding: 8px 12px;
  flex-shrink: 0; background: rgba(0,0,0,0.2);
}
.wp-videos.hidden { display: none; }
.wp-video-wrap {
  flex: 1; border-radius: 12px; overflow: hidden;
  background: #0a020a; position: relative;
  aspect-ratio: 4/3;
  border: 1px solid rgba(255,255,255,0.08);
}
.wp-video-wrap video { width: 100%; height: 100%; object-fit: cover; display: block; }
.wp-video-label {
  position: absolute; bottom: 4px; left: 6px;
  font-size: 0.6rem; color: rgba(255,255,255,0.7);
  font-family: 'DM Sans', sans-serif; font-weight: 600;
  background: rgba(0,0,0,0.5); border-radius: 6px; padding: 2px 5px;
}
.wp-video-mine .wp-video-label  { color: #7ab8f5; }
.wp-video-other .wp-video-label { color: #f5a0b0; }
.wp-video-placeholder {
  width: 100%; height: 100%; display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 4px;
  color: rgba(255,255,255,0.25); font-size: 0.65rem;
  font-family: 'DM Sans', sans-serif;
}
.wp-video-placeholder-icon { font-size: 1.5rem; opacity: 0.4; }
.wp-video-link-label { color: rgba(255,255,255,.72); font: 12px 'DM Sans',sans-serif; margin-top: 8px; }
.wp-shared-player { flex-shrink: 0; padding: 8px 10px; background: #080208; }
.wp-shared-player[hidden] { display: none; }
.wp-shared-player-title { color: #fff; font: 600 12px 'DM Sans',sans-serif; padding: 0 0 7px; }
.wp-shared-player iframe, .wp-shared-player #wp-shared-iframe { display: block; width: 100%; aspect-ratio: 16/9; min-height: 160px; border: 0; border-radius: 10px; background: #000; }


/* ── Barra de reações ── */
.wp-reactions-bar {
  display: flex; gap: 4px; padding: 6px 12px;
  overflow-x: auto; flex-shrink: 0;
  scrollbar-width: none; border-bottom: 1px solid rgba(255,255,255,0.05);
}
.wp-reactions-bar::-webkit-scrollbar { display: none; }
.wp-reaction-quick {
  background: rgba(255,255,255,0.06); border: none; border-radius: 8px;
  font-size: 1.1rem; padding: 4px 7px; cursor: pointer;
  transition: transform 0.1s, background 0.1s; flex-shrink: 0;
}
.wp-reaction-quick:active { transform: scale(1.3); background: rgba(232,83,111,0.2); }

/* ── Chat ── */
.wp-chat {
  flex: 1; overflow-y: auto; padding: 10px 12px;
  display: flex; flex-direction: column; gap: 6px;
  scrollbar-width: thin; scrollbar-color: rgba(232,83,111,0.3) transparent;
}
.wp-chat::-webkit-scrollbar { width: 3px; }
.wp-chat::-webkit-scrollbar-thumb { background: rgba(232,83,111,0.3); border-radius: 3px; }

.wp-msg {
  display: flex; flex-direction: column; max-width: 82%; animation: wpMsgIn 0.25s ease;
}
@keyframes wpMsgIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
.wp-msg--mine  { align-self: flex-end; align-items: flex-end; }
.wp-msg--other { align-self: flex-start; align-items: flex-start; }

.wp-msg-bubble {
  padding: 7px 11px; border-radius: 16px; max-width: 100%;
  font-family: 'DM Sans', sans-serif; font-size: 0.82rem; line-height: 1.45;
  word-break: break-word;
}
.wp-msg--mine  .wp-msg-bubble { background: linear-gradient(135deg, #e8536f, #c73a57); color: white; border-bottom-right-radius: 4px; }
.wp-msg--other .wp-msg-bubble { background: rgba(255,255,255,0.1); color: rgba(255,255,255,0.9); border-bottom-left-radius: 4px; border: 1px solid rgba(255,255,255,0.1); }

.wp-msg-photo { width: 100%; max-width: 200px; border-radius: 12px; margin-top: 3px; display: block; cursor: pointer; }
.wp-msg-photo:active { opacity: 0.8; }

.wp-msg-author {
  font-size: 0.6rem; font-family: 'DM Sans', sans-serif;
  margin-bottom: 2px; font-weight: 600; letter-spacing: 0.04em;
}
.wp-msg--mine  .wp-msg-author { color: rgba(232,83,111,0.7); }
.wp-msg--other .wp-msg-author { color: rgba(74,144,217,0.8); }

.wp-msg-time { font-size: 0.58rem; color: rgba(255,255,255,0.25); margin-top: 3px; font-family: 'DM Sans', sans-serif; }

/* Reação flutuante sobre o player */
.wp-float-reaction {
  position: fixed; pointer-events: none; z-index: 10450;
  font-size: 2.2rem; animation: wpReactionFloat 2.2s ease-out forwards;
  text-shadow: 0 2px 12px rgba(0,0,0,0.4);
}
@keyframes wpReactionFloat {
  0%   { transform: translateY(0) scale(0.5);   opacity: 0; }
  15%  { transform: translateY(-20px) scale(1.3); opacity: 1; }
  70%  { transform: translateY(-90px) scale(1);  opacity: 1; }
  100% { transform: translateY(-160px) scale(0.7); opacity: 0; }
}

/* Reação no chat (mensagem especial) */
.wp-msg--reaction .wp-msg-bubble {
  background: transparent; border: none; font-size: 2rem;
  padding: 2px 6px; line-height: 1;
}

/* Sistema de mensagem de status */
.wp-status-msg {
  text-align: center; font-size: 0.7rem; color: rgba(255,255,255,0.3);
  font-family: 'DM Sans', sans-serif; font-style: italic; padding: 4px 0;
}

/* ── Input ── */
.wp-input-area {
  padding: 8px 10px 12px; flex-shrink: 0;
  border-top: 1px solid rgba(255,255,255,0.07);
  position: relative;
}
.wp-emoji-picker {
  position: absolute; bottom: 100%; left: 10px; right: 10px;
  background: #1a0510; border: 1px solid rgba(232,83,111,0.25);
  border-radius: 16px; padding: 10px;
  display: none; grid-template-columns: repeat(10, 1fr); gap: 4px;
  box-shadow: 0 -8px 32px rgba(0,0,0,0.4);
  max-height: 160px; overflow-y: auto;
}
.wp-emoji-picker.open { display: grid; animation: wpMsgIn 0.2s ease; }
.wp-emoji-opt {
  background: none; border: none; font-size: 1.3rem; cursor: pointer;
  border-radius: 8px; padding: 4px; transition: background 0.1s;
  display: flex; align-items: center; justify-content: center;
}
.wp-emoji-opt:hover { background: rgba(255,255,255,0.1); }
.wp-input-row {
  display: flex; gap: 6px; align-items: center;
}
.wp-chat-input {
  flex: 1; background: rgba(255,255,255,0.08);
  border: 1px solid rgba(255,255,255,0.12); border-radius: 20px;
  color: white; padding: 7px 13px; font-size: 0.82rem;
  font-family: 'DM Sans', sans-serif; outline: none;
  transition: border-color 0.2s;
}
.wp-chat-input:focus { border-color: rgba(232,83,111,0.5); }
.wp-chat-input::placeholder { color: rgba(255,255,255,0.3); }
.wp-send-btn {
  background: linear-gradient(135deg, #e8536f, #c73a57);
  color: white; border: none; border-radius: 50%; width: 32px; height: 32px;
  cursor: pointer; font-size: 0.8rem; display: flex; align-items: center; justify-content: center;
  flex-shrink: 0; transition: transform 0.15s, box-shadow 0.15s;
  box-shadow: 0 3px 10px rgba(232,83,111,0.4);
}
.wp-send-btn:active { transform: scale(0.9); }

/* ── Tela de espera/convite ── */
.wp-waiting {
  position: absolute; inset: 60px 0 0 0;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 10px; padding: 20px; text-align: center;
  background: linear-gradient(180deg, #120408 0%, #1c0810 100%);
  z-index: 2;
}
.wp-waiting.hidden { display: none; }
.wp-waiting-icon { font-size: 3rem; animation: wpPulse 2s infinite; }
.wp-waiting-title { font-family: 'Playfair Display', serif; font-size: 1.2rem; color: white; font-weight: 700; }
.wp-waiting-sub { font-family: 'DM Sans', sans-serif; font-size: 0.8rem; color: rgba(255,255,255,0.5); }
.wp-waiting-hint { font-size: 0.72rem; color: rgba(255,255,255,0.3); font-family: 'DM Sans', sans-serif; min-height: 1.2em; }

/* ── Upload loading ── */
.wp-uploading {
  font-size: 0.72rem; color: rgba(232,83,111,0.7);
  font-family: 'DM Sans', sans-serif; text-align: center; padding: 4px 0;
}

@media (prefers-reduced-motion: reduce) {
  .wp-panel, .wp-notif, .wp-msg, .wp-reaction, .wp-waiting-icon,
  .wp-notif-icon, .wp-status-dot { animation: none !important; transition: none !important; }
}
  `;
  document.head.appendChild(s);
}

/* ────────────────────────────────────────────
   PAINEL — ABRIR / FECHAR
──────────────────────────────────────────── */
function _openPanel() {
  const panel = document.getElementById('wp-panel');
  if (!panel) return;
  panel.classList.add('open');

  // Detecta nome automaticamente via localStorage (casinha ativa)
  if (!_myName) {
    try { _myName = localStorage.getItem('pe_active_player') || 'pietro'; } catch { _myName = 'pietro'; }
  }

  // Atualiza label de "chamar quem"
  const other = _myName === 'pietro' ? 'Emilly' : 'Pietro';
  const waitTitle = panel.querySelector('.wp-waiting-title');
  if (waitTitle) waitTitle.textContent = `Chamar a ${other}?`;
  const invBtn = document.getElementById('wp-invite-action-btn');
  if (invBtn) invBtn.textContent = `Convidar ${other} 💕`;

  // Se já há sessão ativa, reconecta
  _checkExistingSession();
}

function _closePanel() {
  document.getElementById('wp-panel')?.classList.remove('open');
}

/* ────────────────────────────────────────────
   VERIFICAR SESSÃO EXISTENTE
──────────────────────────────────────────── */
async function _checkExistingSession() {
  if (!_db) return;
  try {
    const snap = await getDoc(_wpDoc);
    if (snap.exists() && snap.data().status === 'active') {
      const data = snap.data();
      _sessionId = data.sessionId;
      _isHost    = data.host === _myName;
      // FIX: pré-popula _lastKnownStatus para evitar mensagem "entrou!" espúria ao reconectar
      _lastKnownStatus = 'active';
      _showChatUI();
      _subscribeSession();
      _renderMessages(data.messages || []);
    }
  } catch (e) {}
}

/* ────────────────────────────────────────────
   CONVITE
──────────────────────────────────────────── */
function _shareRecipient() {
  return _myName === 'pietro' ? 'Emilly' : _myName === 'emilly' ? 'Pietro' : 'a outra pessoa';
}

function _confirmRemoteSend(message) {
  if (typeof window.confirm !== 'function') {
    window.showToast?.('Não foi possível abrir a confirmação; nada foi enviado.');
    return false;
  }
  return window.confirm(message) === true;
}

async function _sendInvite() {
  if (!_db || !_myName) return 'failed';
  const recipient = _shareRecipient();
  const title = _pendingVideo?.title || 'Cinema em Dupla';
  const videoUrl = _pendingVideo?.url || '';
  if (!_confirmRemoteSend(makeInviteConfirmationText({ recipient, title, url: videoUrl }))) {
    _pendingVideo = null;
    const cancelledHint = document.getElementById('wp-waiting-hint');
    if (cancelledHint) cancelledHint.textContent = 'Convite cancelado; nada foi enviado.';
    return 'cancelled';
  }

  const btn = document.getElementById('wp-invite-action-btn');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Enviando…'; }

  const hint = document.getElementById('wp-waiting-hint');
  if (hint) hint.textContent = '';

  _sessionId = Date.now().toString(36);
  _isHost    = true;

  try {
    // Cria sessão no Firebase
    await setDoc(_wpDoc, {
      status     : 'waiting',
      host       : _myName,
      sessionId  : _sessionId,
      content    : title,
      videoUrl   : videoUrl,
      videoStatus: 'sent',
      videoMode  : 'remote',
      messages   : [],
      reactions  : [],
      createdAt  : Date.now(),
    });

    // Escreve convite separado (o outro escuta isto)
    await setDoc(_notifDoc, {
      from      : _myName,
      to        : _myName === 'pietro' ? 'emilly' : 'pietro',
      content   : title,
      videoUrl  : videoUrl,
      videoStatus: 'sent',
      videoMode  : 'remote',
      sessionId : _sessionId,
      ts        : Date.now(),
      status    : 'pending',
    });

    if (videoUrl) showSharedVideo(videoUrl, title);
    const sentVideo = transitionVideoStatus(_pendingVideo, 'sent');
    if (sentVideo) window.dispatchEvent(new CustomEvent('watchparty:video-state', { detail: sentVideo }));
    _pendingVideo = null;
    if (hint) hint.textContent = `⏳ Aguardando ${recipient} entrar…`;
    const dot = document.getElementById('wp-status-dot');
    if (dot) { dot.className = 'wp-status-dot waiting'; }

    // Escuta quando aceitar
    _subscribeSession();

    if (btn) { btn.textContent = '⏳ Aguardando…'; }
    return 'sent';
  } catch(e) {
    if (btn) { btn.disabled = false; btn.textContent = 'Tentar novamente'; }
    if (hint) hint.textContent = '❌ Erro ao enviar. Tente de novo.';
    return 'failed';
  }
}

/* ────────────────────────────────────────────
   ESCUTAR CONVITE (para o outro lado)
──────────────────────────────────────────── */
function _listenForInvite() {
  if (!_db) return;

  if (_unsubNotif) { _unsubNotif(); _unsubNotif = null; }

  _unsubNotif = onSnapshot(_notifDoc, snap => {
    if (!snap.exists()) return;
    const data = snap.data();
    // Só exibe se for para MIM (i.e. eu NÃO sou quem enviou)
    if (data.status !== 'pending') return;
    // FIX BUG-1: _myName pode ser null se pe_active_player não estava no localStorage no boot.
    // Tenta resolver aqui antes de descartar — o usuário pode ter feito login depois do init.
    if (!_myName) {
      try { _myName = localStorage.getItem('pe_active_player') || null; } catch {}
    }
    if (!_myName) return;               // ainda null → não sabemos quem somos, ignora
    if (data.from === _myName || (data.to && data.to !== _myName)) return;  // só o destinatário recebe

    const notif = document.getElementById('wp-notif');
    if (!notif) return;

    const other = data.from === 'pietro' ? 'Pietro 💙' : 'Emilly 💗';
    _activeInviteData = { ...data };
    _renderReceivedInvite(_activeInviteData);
    const titleEl = document.getElementById('wp-notif-title');
    const subEl   = document.getElementById('wp-notif-sub');
    if (titleEl) titleEl.textContent = `${other} te convidou!`;
    if (subEl)   subEl.textContent   = `🎬 ${data.content || 'Um vídeo especial'} · toque para entrar ou ver depois`;

    notif.classList.add('show');
    window.dispatchEvent(new CustomEvent('pestinha:watch-invite', { detail: { from: data.from, content: data.content, videoUrl: data.videoUrl || '', status: data.status } }));

    // FIX BUG-5: usa variável de módulo _inviteDismissTimer (não prop de função)
    clearTimeout(_inviteDismissTimer);
    _inviteDismissTimer = setTimeout(() => notif.classList.remove('show'), 30000);
  }, () => {});
}

async function _acceptInvite() {
  const notif = document.getElementById('wp-notif');
  notif?.classList.remove('show');
  clearTimeout(_inviteDismissTimer);   // FIX BUG-5
  _inviteDismissTimer = null;

  _isHost = false;
  try {
    const snap = await getDoc(_notifDoc);
    if (!snap.exists()) return;
    const inviteData = snap.data();
    if (inviteData.status !== 'pending' && inviteData.status !== 'deferred') return;
    _activeInviteData = { ...inviteData };
    _sessionId = inviteData.sessionId;
    if (inviteData.videoUrl) showSharedVideo(inviteData.videoUrl, inviteData.content);

    // Atualiza status
    await setDoc(_wpDoc, { status: 'active', guest: _myName }, { merge: true });
    await setDoc(_notifDoc, { status: 'accepted' }, { merge: true });
    _clearDeferredInvite();

    // FIX: pré-popula _lastKnownStatus — o guest mesmo acaba de entrar, não precisa de notificação de transição
    _lastKnownStatus = 'active';
    _openPanel();
    _showChatUI();
    _subscribeSession();
    _appendStatusMsg(`Você entrou! 💕 Curtam o filme juntos 🎬`);
  } catch(e) {
    window.showToast?.('❌ Erro ao entrar na sessão.');
  }
}

async function _declineInvite() {
  document.getElementById('wp-notif')?.classList.remove('show');
  clearTimeout(_inviteDismissTimer);   // FIX BUG-5
  _inviteDismissTimer = null;
  try {
    await setDoc(_notifDoc, { status: 'declined' }, { merge: true });
  } catch(e) {}
  _activeInviteData = null;
  _clearDeferredInvite();
  _hideReceivedInvite();
}

async function _deferInvite() {
  document.getElementById('wp-notif')?.classList.remove('show');
  clearTimeout(_inviteDismissTimer);
  _inviteDismissTimer = null;
  const data = _activeInviteData;
  if (!data) return;
  _saveDeferredInvite(data);
  try { await setDoc(_notifDoc, { status: 'deferred' }, { merge: true }); } catch(e) {}
  window.showToast?.('Guardei o vídeo no Cinema em Dupla para você ver depois.');
}

function _deferredInviteKey() {
  return _myName ? `nosso-tempo:watchparty:deferred:${_myName}` : '';
}

function _saveDeferredInvite(data) {
  try { const key = _deferredInviteKey(); if (key) localStorage.setItem(key, JSON.stringify(data)); } catch(e) {}
}

function _clearDeferredInvite() {
  try { const key = _deferredInviteKey(); if (key) localStorage.removeItem(key); } catch(e) {}
}

function _restoreDeferredInvite() {
  try {
    const key = _deferredInviteKey();
    const saved = key ? JSON.parse(localStorage.getItem(key) || 'null') : null;
    if (saved?.videoUrl) { _activeInviteData = saved; _renderReceivedInvite(saved); }
  } catch(e) {}
}

function _hideReceivedInvite() {
  const card = document.getElementById('wp-received-video');
  if (card) card.hidden = true;
}

function _renderReceivedInvite(data) {
  if (!data?.videoUrl) return;
  const card = document.getElementById('wp-received-video');
  if (!card) return;
  const title = document.getElementById('wp-received-video-title');
  const from = document.getElementById('wp-received-video-from');
  const thumb = document.getElementById('wp-received-video-thumb');
  const youtube = document.getElementById('wp-received-video-youtube');
  const sender = data.from === 'pietro' ? 'Pietro' : 'Emilly';
  if (title) title.textContent = data.content || 'Vídeo do YouTube';
  const videoState = data.videoStatus ? { status: data.videoStatus, mode: data.videoMode || 'remote' } : null;
  if (from) from.textContent = `Enviado por ${sender} · ${videoState ? getVideoStatusLabel(videoState) : (data.status === 'deferred' ? 'guardado para depois' : 'aguardando você')}`;
  const parsed = parseYouTubeVideo(data.videoUrl);
  if (parsed?.id && thumb) { thumb.src = `https://i.ytimg.com/vi/${encodeURIComponent(parsed.id)}/hqdefault.jpg`; thumb.hidden = false; }
  if (youtube && parsed?.url) { youtube.href = parsed.url; youtube.hidden = false; }
  card.hidden = false;
}

/* ────────────────────────────────────────────
   SUBSCRIBE — Escuta mudanças na sessão
──────────────────────────────────────────── */
function _subscribeSession() {
  if (_unsub) { _unsub(); _unsub = null; }
  if (!_wpDoc) return;

  _unsub = onSnapshot(_wpDoc, snap => {
    if (!snap.exists()) return;
    const data = snap.data();

    // BUG-W1/W3 FIX: só executa ações de transição quando o status MUDA, não a cada snapshot.
    // Sem isso: toda mensagem do chat dispara "entrou!" de novo e chama _showChatUI repetidamente.
    const prevStatus = _lastKnownStatus;
    _lastKnownStatus = data.status;

    if (data.status === 'active' && _isHost && prevStatus !== 'active') {
      // Transição waiting → active: parceiro acabou de entrar
      _showChatUI();
      const dot = document.getElementById('wp-status-dot');
      if (dot) dot.className = 'wp-status-dot connected';
      const other = _myName === 'pietro' ? 'Emilly 💗' : 'Pietro 💙';
      _appendStatusMsg(`${other} entrou! Vamos assistir juntos 🎬`);
    }

    _renderMessages(data.messages || []);

    // BUG-W2 FIX: usa timestamp da reação para evitar re-flutuar a mesma em cada snapshot.
    // Sem isso: cada nova mensagem do chat re-dispara a última reação do parceiro.
    if (data.lastReaction && data.lastReaction.from !== _myName) {
      const reactionTs = data.lastReaction.ts || 0;
      if (reactionTs > _lastReactionTs) {
        _lastReactionTs = reactionTs;
        _spawnFloatingReaction(data.lastReaction.emoji);
      }
    }

    // ── SINCRONIZAÇÃO DE VÍDEO (para o guest) ────────────────────────────
    if (!_isHost && data.videoSync) {
      const vs = data.videoSync;
      const lastSyncTs = _lastSyncTs;
      // Evita processar o mesmo evento duas vezes
      if (vs.updatedAt && vs.updatedAt > lastSyncTs) {
        _lastSyncTs = vs.updatedAt;
        _handleVideoSync(vs);
      }
    }

    // Sessão encerrada pelo outro
    if (data.status === 'ended') {
      _onSessionEnded(false);
    }
  }, () => {});
}

/* ────────────────────────────────────────────
   SINCRONIZAÇÃO DE VÍDEO (link do YouTube escolhido no convite)
──────────────────────────────────────────── */
function parseYouTubeVideo(value) {
  try {
    const url = new URL(String(value || '').trim());
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    let id = '';
    if (host === 'youtu.be') id = url.pathname.split('/').filter(Boolean)[0] || '';
    else if (['youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)) {
      if (url.pathname === '/watch') id = url.searchParams.get('v') || '';
      else if (/^\/(embed|shorts|live)\//.test(url.pathname)) id = url.pathname.split('/')[2] || '';
    }
    if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) return null;
    return { id, url: `https://www.youtube.com/watch?v=${id}`, title: 'Vídeo do YouTube' };
  } catch { return null; }
}
function loadYouTubeIframeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (_ytReadyPromise) return _ytReadyPromise;
  _ytReadyPromise = new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { try { previous?.(); } catch (_) {} resolve(window.YT); };
    if (!document.querySelector('script[data-watchparty-youtube-api]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.dataset.watchpartyYoutubeApi = '1';
      script.onerror = () => reject(new Error('Não consegui carregar o player do YouTube.'));
      document.head.appendChild(script);
    }
  });
  return _ytReadyPromise;
}
async function showSharedVideo(value, title = 'Vídeo do YouTube') {
  const parsed = parseYouTubeVideo(value);
  if (!parsed) return false;
  const wrap = document.getElementById('wp-shared-player');
  const frame = document.getElementById('wp-shared-iframe');
  const heading = document.getElementById('wp-shared-player-title');
  if (!wrap || !frame) return false;
  heading.textContent = title || 'Vídeo do YouTube';
  wrap.hidden = false;
  try {
    const YT = await loadYouTubeIframeApi();
    if (_ytPlayer?.loadVideoById) {
      _ytPlayer.loadVideoById(parsed.id);
      return true;
    }
    _ytPlayer = new YT.Player('wp-shared-iframe', {
      width: '100%', height: '100%', videoId: parsed.id,
      playerVars: { playsinline: 1, rel: 0, origin: location.origin },
      events: {
        onReady: () => { if (_isHost && _sessionId) publishYouTubeState(); else if (_pendingYtState) { const pending = _pendingYtState; _pendingYtState = null; applyYouTubeState(pending); } },
        onStateChange: event => {
          if (!_isHost || !_sessionId || ![0,1,2].includes(event.data) || _ytLastState === event.data) return;
          _ytLastState = event.data;
          publishYouTubeState();
          if (event.data === 1) {
            clearInterval(_ytSyncTimer);
            _ytSyncTimer = setInterval(publishYouTubeState, 3000);
          } else clearInterval(_ytSyncTimer);
        }
      }
    });
    return true;
  } catch (error) {
    console.warn('[WatchParty] YouTube player indisponível:', error);
    frame.innerHTML = '';
    const link = document.createElement('a');
    link.href = parsed.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.textContent = 'Abrir vídeo no YouTube';
    frame.appendChild(link);
    return false;
  }
}
async function publishYouTubeState() {
  if (!_isHost || !_sessionId || !_ytPlayer?.getCurrentTime) return;
  try {
    await setDoc(_wpDoc, { videoSync: {
      action: 'yt-state', videoId: _ytPlayer.getVideoData?.().video_id || '',
      state: _ytPlayer.getPlayerState?.(), currentTime: _ytPlayer.getCurrentTime(),
      updatedAt: Date.now()
    } }, { merge: true });
  } catch (_) {}
}
async function applyYouTubeState(sync) {
  if (!_ytPlayer?.getCurrentTime || !sync) return;
  const current = _ytPlayer.getCurrentTime();
  if (Number.isFinite(sync.currentTime) && Math.abs(current - sync.currentTime) > 2.2) {
    try { _ytPlayer.seekTo(sync.currentTime, true); } catch (_) {}
  }
  try {
    if (sync.state === 1) _ytPlayer.playVideo();
    else if (sync.state === 2 || sync.state === 0) _ytPlayer.pauseVideo();
  } catch (_) {}
}

function _handleVideoSync(vs) {
  if (vs.action === 'yt-state') {
    if (!_ytPlayer && vs.videoId) { _pendingYtState = vs; void showSharedVideo(`https://youtu.be/${vs.videoId}`, 'Assistindo juntos'); }
    else void applyYouTubeState(vs);
  } else if (vs.action === 'youtube' && vs.videoUrl) {
    void showSharedVideo(vs.videoUrl, vs.title || 'Vídeo do YouTube');
  }
}

/* ────────────────────────────────────────────
   CHAT — MENSAGENS
──────────────────────────────────────────── */
async function _sendMessage() {
  if (!_chatInput || !_db) return;
  const text = _chatInput.value.trim();
  if (!text) return;
  if (containsExternalLink(text) && !_confirmRemoteSend(makeLinkConfirmationText({ recipient: _shareRecipient(), message: text }))) return;

  _chatInput.value = '';
  _closeEmojiPicker();

  const msg = {
    id     : Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    from   : _myName,
    text   : text,
    type   : 'text',
    ts     : Date.now(),
  };

  try {
    await updateDoc(_wpDoc, { messages: arrayUnion(msg) });
  } catch(e) {
    // Se updateDoc falhar (doc não existe), usa setDoc merge
    try { await setDoc(_wpDoc, { messages: [msg] }, { merge: true }); } catch {}
  }
}

async function _sendReaction(emoji) {
  if (!_db) return;

  // Adiciona como mensagem no chat
  const msg = {
    id   : Date.now().toString(36),
    from : _myName,
    text : emoji,
    type : 'reaction',
    ts   : Date.now(),
  };

  // Floata na própria tela imediatamente
  _spawnFloatingReaction(emoji);

  try {
    await updateDoc(_wpDoc, {
      messages     : arrayUnion(msg),
      lastReaction : { emoji, from: _myName, ts: Date.now() },
    });
  } catch(e) {
    try { await setDoc(_wpDoc, { messages: [msg], lastReaction: { emoji, from: _myName, ts: Date.now() } }, { merge: true }); } catch {}
  }
}

/* ────────────────────────────────────────────
   UPLOAD DE FOTO
──────────────────────────────────────────── */
function _triggerPhotoUpload() {
  document.getElementById('wp-photo-input')?.click();
}

async function _handlePhotoUpload(input) {
  const file = input.files?.[0];
  if (!file) return;
  input.value = '';
  if (!file.type?.startsWith('image/') || file.type === 'image/svg+xml') {
    window.showToast?.('Escolha um arquivo de imagem para compartilhar.');
    return;
  }
  const confirmation = makePhotoConfirmationText({ recipient: _shareRecipient(), fileName: file.name, sizeBytes: file.size });
  if (!_confirmRemoteSend(confirmation)) {
    window.showToast?.('Foto cancelada; nada foi enviado.');
    return;
  }

  const chat = document.getElementById('wp-chat');
  const loading = document.createElement('div');
  loading.className = 'wp-uploading';
  loading.textContent = '📸 Enviando foto…';
  chat?.appendChild(loading);
  chat?.scrollTo({ top: chat.scrollHeight, behavior: 'smooth' });

  try {
    const compressed = await optimizeImageFile(file);
    const localUrl = await fileToDataURL(compressed, { maxBytes: 100 * 1024 });
    loading.remove();
    const msg = {
      id   : Date.now().toString(36),
      from : _myName,
      text : localUrl,
      type : 'photo',
      ts   : Date.now(),
    };
    await updateDoc(_wpDoc, { messages: arrayUnion(msg) }).catch(() =>
      setDoc(_wpDoc, { messages: [msg] }, { merge: true })
    );
  } catch(e) {
    loading.remove();
    window.showToast?.(`❌ ${e?.message || 'Não foi possível salvar a foto.'}`);
  }
}

/* ────────────────────────────────────────────
   RENDER MENSAGENS
──────────────────────────────────────────── */
function _renderMessages(messages) {
  const chat = document.getElementById('wp-chat');
  if (!chat) return;

  // Preserva scroll se já está no fundo
  const atBottom = chat.scrollHeight - chat.clientHeight - chat.scrollTop < 60;

  // Renderiza apenas mensagens novas (evita re-render total)
  const rendered = new Set(Array.from(chat.querySelectorAll('[data-msg-id]')).map(el => el.dataset.msgId));

  // FIX BUG-6: ordena por timestamp antes de renderizar (evita mensagens fora de ordem por race condition)
  const sorted = [...messages].sort((a, b) => (a.ts || 0) - (b.ts || 0));

  sorted.forEach(msg => {
    if (rendered.has(msg.id)) return;
    const isMine = msg.from === _myName;
    const div = document.createElement('div');
    div.dataset.msgId = msg.id;

    if (msg.type === 'reaction') {
      div.className = `wp-msg wp-msg--reaction wp-msg--${isMine ? 'mine' : 'other'}`;
      div.innerHTML = `<div class="wp-msg-bubble">${msg.text}</div>`;
    } else if (msg.type === 'photo') {
      div.className = `wp-msg wp-msg--${isMine ? 'mine' : 'other'}`;
      // FIX BUG-7: URL do usuário não pode ser interpolada em atributos HTML (XSS).
      // Usa setAttribute + addEventListener para isolar o valor da URL.
      const safeUrl = _escapeHtml(msg.text);
      div.innerHTML = `
        <div class="wp-msg-author">${isMine ? 'Você' : (msg.from === 'pietro' ? 'Pietro 💙' : 'Emilly 💗')}</div>
        <img src="${safeUrl}" class="wp-msg-photo" loading="lazy">
        <div class="wp-msg-time">${_formatTime(msg.ts)}</div>
      `;
      div.querySelector('img').addEventListener('click', function () {
        window.open(msg.text, '_blank', 'noopener,noreferrer');
      });
    } else {
      div.className = `wp-msg wp-msg--${isMine ? 'mine' : 'other'}`;
      div.innerHTML = `
        <div class="wp-msg-author">${isMine ? 'Você' : (msg.from === 'pietro' ? 'Pietro 💙' : 'Emilly 💗')}</div>
        <div class="wp-msg-bubble">${_escapeHtml(msg.text)}</div>
        <div class="wp-msg-time">${_formatTime(msg.ts)}</div>
      `;
    }
    chat.appendChild(div);
  });

  if (atBottom) chat.scrollTo({ top: chat.scrollHeight, behavior: 'smooth' });
}

function _appendStatusMsg(text) {
  const chat = document.getElementById('wp-chat');
  if (!chat) return;
  const div = document.createElement('div');
  div.className = 'wp-status-msg';
  div.textContent = text;
  chat.appendChild(div);
  chat.scrollTo({ top: chat.scrollHeight, behavior: 'smooth' });
}

/* ────────────────────────────────────────────
   REAÇÃO FLUTUANTE
──────────────────────────────────────────── */
function _spawnFloatingReaction(emoji) {
  const el = document.createElement('div');
  el.className = 'wp-float-reaction';
  el.textContent = emoji;
  // Posição aleatória na parte inferior da tela
  el.style.left  = (10 + Math.random() * 80) + 'vw';
  el.style.bottom = 'calc(120px + env(safe-area-inset-bottom, 0px))';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2400);
}

/* ────────────────────────────────────────────
   CÂMERA / MICROFONE (WebRTC)
──────────────────────────────────────────── */
async function _toggleCam() {
  const btn = document.getElementById('wp-cam-btn');

  if (_camOn) {
    // FIX BUG-13/14: para tracks de vídeo com .stop() (libera hardware), não só .enabled=false
    _localStream?.getVideoTracks().forEach(t => { t.stop(); _localStream.removeTrack(t); });
    _camOn = false;
    if (btn) { btn.classList.remove('active'); btn.textContent = '📷'; }
    const vid = document.getElementById('wp-video-mine');
    if (vid) vid.srcObject = null;
    _hideVideoIfBothOff();
    return;
  }

  try {
    // FIX BUG-13: para stream anterior completo antes de criar novo
    if (_localStream) {
      _localStream.getTracks().forEach(t => t.stop());
      _localStream = null;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: _micOn });
    _localStream = stream;
    _camOn = true;
    if (btn) { btn.classList.add('active'); btn.textContent = '📹'; }
    const vid = document.getElementById('wp-video-mine');
    if (vid) vid.srcObject = stream;
    document.getElementById('wp-videos')?.classList.remove('hidden');
    _updateVideoLabels();
  } catch(e) {
    window.showToast?.('❌ Câmera não disponível ou sem permissão.');
  }
}

async function _toggleMic() {
  const btn = document.getElementById('wp-mic-btn');

  if (_micOn) {
    // FIX BUG-14: track.stop() libera o hardware; track.enabled=false apenas silencia mas mantém a câmera acesa
    _localStream?.getAudioTracks().forEach(t => { t.stop(); _localStream?.removeTrack(t); });
    _micOn = false;
    if (btn) { btn.classList.remove('active'); btn.classList.add('muted'); btn.textContent = '🔇'; }
    return;
  }

  try {
    if (_localStream) {
      // Adiciona audio ao stream existente
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStream.getAudioTracks().forEach(t => _localStream.addTrack(t));
    } else {
      _localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    }
    _micOn = true;
    if (btn) { btn.classList.add('active'); btn.classList.remove('muted'); btn.textContent = '🎙️'; }
    window.showToast?.('🎙️ Microfone ativado! O audio é compartilhado apenas localmente por ora.');
  } catch(e) {
    window.showToast?.('❌ Microfone não disponível.');
  }
}

function _hideVideoIfBothOff() {
  if (!_camOn) {
    const vid = document.getElementById('wp-video-mine');
    if (vid) vid.srcObject = null;
    // Mostra placeholder se sem câmera
    const wrap = document.getElementById('wp-video-mine-wrap');
    if (wrap && !wrap.querySelector('.wp-video-placeholder')) {
      const ph = document.createElement('div');
      ph.className = 'wp-video-placeholder';
      ph.innerHTML = `<div class="wp-video-placeholder-icon">📷</div><div>Câmera desligada</div>`;
      wrap.insertBefore(ph, wrap.firstChild);
    }
  }
}

function _updateVideoLabels() {
  const lm = document.getElementById('wp-video-mine-label');
  const lo = document.getElementById('wp-video-other-label');
  if (lm) lm.textContent = _myName === 'pietro' ? 'Pietro 💙' : 'Emilly 💗';
  if (lo) lo.textContent = _myName === 'pietro' ? 'Emilly 💗' : 'Pietro 💙';
}

/* ────────────────────────────────────────────
   MOSTRAR UI DE CHAT (esconde tela de espera)
──────────────────────────────────────────── */
function _showChatUI() {
  document.getElementById('wp-waiting')?.classList.add('hidden');
  const dot = document.getElementById('wp-status-dot');
  if (dot) dot.className = 'wp-status-dot connected';
  _updateVideoLabels();
}

/* ────────────────────────────────────────────
   EMOJI PICKER
──────────────────────────────────────────── */
function _toggleEmojiPicker() {
  const picker = document.getElementById('wp-emoji-picker');
  if (!picker) return;
  _emojiOpen = !_emojiOpen;
  picker.classList.toggle('open', _emojiOpen);
  document.getElementById('wp-emoji-btn')?.classList.toggle('active', _emojiOpen);
}

function _closeEmojiPicker() {
  _emojiOpen = false;
  document.getElementById('wp-emoji-picker')?.classList.remove('open');
  document.getElementById('wp-emoji-btn')?.classList.remove('active');
}

/* ────────────────────────────────────────────
   ENCERRAR SESSÃO
──────────────────────────────────────────── */
async function _endSession() {
  // Para listeners ANTES do setDoc para não receber o próprio evento de encerramento
  if (_unsub) { _unsub(); _unsub = null; }

  // Para streams
  _localStream?.getTracks().forEach(t => t.stop());
  _localStream = null;
  _camOn = false; _micOn = false;

  try {
    await setDoc(_wpDoc, { status: 'ended', endedBy: _myName, endedAt: Date.now() }, { merge: true });
  } catch(e) {}

  // FIX Bug C6: usa _onSessionEnded(true) para evitar toast "sessão encerrada" para quem encerrou
  _onSessionEnded(true);
}

function _onSessionEnded(byMe) {
  if (_unsub)      { _unsub();      _unsub      = null; }
  if (_unsubNotif) { _unsubNotif(); _unsubNotif = null; }  // FIX BUG-15: limpa listener de convite
  _lastSyncTs      = 0;  // reseta para não bloquear eventos da próxima sessão
  _lastKnownStatus = null;
  _lastReactionTs  = 0;

  _localStream?.getTracks().forEach(t => t.stop());
  _localStream = null;
  _camOn = false; _micOn = false;

  if (!byMe) {
    window.showToast?.('🎬 Sessão de cinema encerrada.');
  }
  _closePanel();
  _resetUI();

  // Reativa listener de convite para próxima sessão (com pequeno delay para evitar loop)
  // BUG-H6: flag previne dois setTimeout simultâneos agendarem dois _listenForInvite
  if (_db && !_listenForInvitePending) {
    _listenForInvitePending = true;
    setTimeout(() => { _listenForInvitePending = false; _listenForInvite(); }, 600);
  }
}

function _resetUI() {
  const chat = document.getElementById('wp-chat');
  if (chat) chat.innerHTML = '';
  document.getElementById('wp-waiting')?.classList.remove('hidden');
  document.getElementById('wp-videos')?.classList.add('hidden');
  const dot = document.getElementById('wp-status-dot');
  if (dot) dot.className = 'wp-status-dot';
  const hint = document.getElementById('wp-waiting-hint');
  if (hint) hint.textContent = '';
  const btn = document.getElementById('wp-invite-action-btn');
  if (btn) { btn.disabled = false; btn.textContent = 'Convidar agora 💕'; }
  const camBtn = document.getElementById('wp-cam-btn');
  if (camBtn) { camBtn.className = 'wp-icon-btn'; camBtn.textContent = '📷'; }
  const micBtn = document.getElementById('wp-mic-btn');
  if (micBtn) { micBtn.className = 'wp-icon-btn'; micBtn.textContent = '🎙️'; }
}

/* ────────────────────────────────────────────
   HELPERS
──────────────────────────────────────────── */
function _formatTime(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function _escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
