const YOUTUBE_URL = /https?:\/\/(?:www\.)?(?:youtube\.com\/[^\s]+|youtu\.be\/[^\s]+)/i;
const INVITE_WORDS = /\b(?:liga|ligue|chama|convide|convida|manda|envia|enviar|bota|bote|coloca|coloque|passa|passe|assistir|assistam|ver|vejam|video|vídeo)\b/i;
const RECIPIENT = /\b(?:emilly|emily)\b/i;
const RECEIVED_WORDS = /\b(?:mostra|mostre|exibe|exiba|abre|abra|recebi|recebido|mandou|enviou|chegou|vídeo que|video que)\b/i;

function cleanReference(value) {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,:;-]+|[\s,:;.!?-]+$/g, '')
    .trim();
}

function extractSender(input) {
  const match = input.match(/\b(?:do|da|de|pelo|pela|que o|que a)\s+(pietro|emilly|emily)\b/i);
  if (!match) return '';
  const name = match[1].toLowerCase();
  return name === 'pietro' ? 'pietro' : 'emilly';
}

function extractReference(input, youtubeUrl, sender) {
  const withoutUrl = input.replace(youtubeUrl, ' ');
  const withoutSender = sender
    ? withoutUrl.replace(/\b(?:do|da|de|pelo|pela|que o|que a)\s+(?:pietro|emilly|emily)\b/gi, ' ')
    : withoutUrl;
  return cleanReference(withoutSender.replace(/\b(?:soso|emilly|emily|pietro|liga|ligue|chama|convide|convida|manda|envia|enviar|bota|bote|coloca|coloque|passa|passe|quero que|pra mim|para mim|a|o|e|um|uma|veja|vejam|mostra|mostre|exibe|exiba|abre|abra|assista|assistam|assistir|ver|este|esta|esse|essa|neste|nesta|nesse|nessa|tal|video|vídeo|por favor|ao mesmo tempo|juntos|juntas|gente|comigo|procura|para|de|que)\b/gi, ' '));
}

export function parseWatchInviteRequest(value) {
  const input = String(value || '').trim();
  const youtubeUrl = input.match(YOUTUBE_URL)?.[0]?.replace(/[),.!?]+$/, '') || '';
  const recipient = RECIPIENT.test(input) ? 'emilly' : '';
  const sender = extractSender(input);
  const reference = extractReference(input, youtubeUrl, sender);
  const isReceivedRequest = Boolean(sender && RECEIVED_WORDS.test(input) && /\b(?:vídeo|video)\b/i.test(input));
  const isInviteRequest = Boolean(recipient && INVITE_WORDS.test(input) && !isReceivedRequest);

  if (!isInviteRequest) {
    return {
      isRequest: false,
      isReceivedRequest,
      kind: isReceivedRequest ? 'received' : 'unknown',
      recipient,
      sender,
      reference,
      youtubeUrl,
      title: reference || 'Vídeo do YouTube',
      needsLink: false,
    };
  }

  return {
    isRequest: true,
    isReceivedRequest: false,
    kind: 'invite',
    recipient,
    sender,
    reference,
    youtubeUrl,
    title: reference || 'Vídeo do YouTube',
    needsLink: !youtubeUrl,
  };
}
