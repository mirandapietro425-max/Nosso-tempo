import { createVideoDraft } from './watchparty-video-state.js';

export function isSupportedLocalVideoFile(file) {
  return Boolean(
    file &&
    typeof file.name === 'string' &&
    file.name.trim() &&
    typeof file.type === 'string' &&
    file.type.toLowerCase().startsWith('video/')
  );
}

export function createLocalVideoDraft(file) {
  if (!isSupportedLocalVideoFile(file)) return null;
  return createVideoDraft({
    source: 'local',
    title: file.name,
    fileName: file.name,
  });
}

export function videoDraftConfirmationToken(video) {
  if (!video || typeof video !== 'object') return '';
  return JSON.stringify({
    source: String(video.source || ''),
    mode: String(video.mode || ''),
    status: String(video.status || ''),
    title: String(video.title || ''),
    url: String(video.url || ''),
    fileName: String(video.fileName || ''),
  });
}

export function canConfirmRemoteVideo(video, token) {
  return Boolean(
    video &&
    video.source === 'youtube' &&
    video.mode === 'remote' &&
    video.status === 'prepared' &&
    typeof token === 'string' &&
    token.length > 0 &&
    token === videoDraftConfirmationToken(video)
  );
}

export function canSendConfirmedRemoteVideo(video, {
  token,
  expectedToken,
  recipient,
  previewRecipient,
} = {}) {
  return Boolean(
    canConfirmRemoteVideo(video, token) &&
    typeof expectedToken === 'string' &&
    expectedToken === token &&
    typeof recipient === 'string' &&
    recipient.length > 0 &&
    recipient === previewRecipient
  );
}
