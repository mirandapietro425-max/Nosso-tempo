const normalize = value => String(value ?? '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

const FRESH_INFO_PATTERNS = Object.freeze([
  /\b(?:hoje|agora mesmo|neste momento|atualmente|mais recente|ultim[oa]s? noticias?)\b/,
  /\b(?:preco|precos|cotacao|cambio|dolar|euro|bitcoin|valor atual|quanto custa|quanto esta custando)\b/,
  /\b(?:previsao do tempo|clima de hoje|temperatura de hoje|vai chover|tempo agora)\b/,
  /\b(?:placar|resultado ao vivo|resultado de hoje|jogo de hoje|partida de hoje|classificacao atual)\b/,
  /\b(?:presidente(?: atual)? do brasil|quem e o presidente|ministro atual|governador atual|prefeito atual)\b/,
  /\b(?:horario de funcionamento|esta aberto agora|aberto hoje|disponibilidade atual|estoque atual)\b/,
  /\b(?:versao mais recente|ultima versao|lancamento recente|status atual|situacao atual)\b/,
]);

export function requiresFreshInformation(question) {
  const normalized = normalize(question);
  return Boolean(normalized && FRESH_INFO_PATTERNS.some(pattern => pattern.test(normalized)));
}

export function shouldUseFreshInformationRoute(question, { isStudyRequest = false } = {}) {
  return !isStudyRequest && requiresFreshInformation(question);
}

export function getFreshInformationReply() {
  return 'Esse dado pode ter mudado. Eu não consulto a internet ao responder sozinha, então não vou inventar uma informação atual; preparei um link de pesquisa para você conferir fontes recentes.';
}
