const SOURCES = new Set(['youtube', 'local', 'gallery']);
const STATUSES = new Set(['prepared', 'sent', 'received', 'deferred', 'viewed', 'failed']);

export function createVideoDraft({ source = 'youtube', title = 'Vídeo do YouTube', url = '', fileName = '', duration = null, thumbnail = '' } = {}) {
  const normalizedSource = SOURCES.has(source) ? source : 'youtube';
  const localOnly = normalizedSource !== 'youtube';
  return {
    source: normalizedSource,
    mode: localOnly ? 'local-only' : 'remote',
    status: 'prepared',
    title: String(title || 'Vídeo sem título').trim().slice(0, 120),
    url: String(url || '').trim(),
    fileName: String(fileName || '').trim().slice(0, 160),
    duration: Number.isFinite(duration) && duration >= 0 ? duration : null,
    thumbnail: String(thumbnail || '').trim(),
  };
}

export function transitionVideoStatus(video, status) {
  if (!video || !STATUSES.has(status)) return null;
  if (status === 'sent' && video.mode === 'local-only') return { ...video, status: 'failed', failure: 'local-only-not-syncable' };
  return { ...video, status };
}

export function getVideoStatusLabel(video) {
  if (!video) return 'Sem vídeo preparado';
  if (video.failure === 'local-only-not-syncable') return 'Disponível apenas neste aparelho; não sincronizado';
  const labels = {
    prepared: 'Prévia pronta para confirmação',
    sent: 'Convite enviado',
    received: 'Vídeo recebido',
    deferred: 'Guardado para assistir depois',
    viewed: 'Marcado como visto',
    failed: 'Falha ao preparar ou enviar',
  };
  return labels[video.status] || 'Estado do vídeo desconhecido';
}
