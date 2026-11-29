const YOUTUBE_URL = /https?:\/\/(?:www\.)?(?:youtube\.com\/[^\s]+|youtu\.be\/[^\s]+)/i;
const INVITE_WORDS = /\b(?:liga|ligue|chama|convide|convida|manda|envia|enviar|bota|bote|coloca|coloque|passa|passe|assistir|assistam|ver|vejam|video|vídeo)\b/i;
const RECIPIENT = /\b(?:emilly|emily)\b/i;

export function parseWatchInviteRequest(value) {
  const input = String(value || '').trim();
  if (!input || !RECIPIENT.test(input) || !INVITE_WORDS.test(input)) {
    return { isRequest: false, youtubeUrl: '', title: '', needsLink: false };
  }
  const youtubeUrl = input.match(YOUTUBE_URL)?.[0]?.replace(/[),.!?]+$/, '') || '';
  const title = input
    .replace(youtubeUrl, '')
    .replace(/\b(?:soso|liga|ligue|chama|convide|convida|manda|envia|enviar|bota|bote|coloca|coloque|passa|passe|quero que|pra mim|para mim|a|o|e|um|uma|emilly|emily|veja|vejam|assista|assistam|assistir|ver|este|esta|esse|essa|neste|nesta|nesse|nessa|tal|video|vídeo|por favor|ao mesmo tempo|juntos|juntas|gente|comigo|procura|para)\b/gi, ' ')
    .replace(/[,:;!?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return { isRequest: true, youtubeUrl, title: title || 'Vídeo do YouTube', needsLink: !youtubeUrl };
}
