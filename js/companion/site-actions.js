/*
 * Comandos internos autorizados do Nosso Tempo.
 * O parser só reconhece alvos conhecidos; nunca executa texto arbitrário.
 */
const TARGETS = Object.freeze([
  { id: 'sec-estudos', label: 'Estudos', aliases: ['estudos', 'estudio de estudos', 'mural de estudos', 'sala de estudos', 'estudar'] },
  { id: 'sec-dueto', label: 'Cinema em Dupla', aliases: ['cinema', 'cinema em dupla', 'duo', 'assistir juntos', 'filmes', 'filme', 'series', 'serie', 'doramas', 'romance', 'animacoes', 'animacao'] },
  { id: 'sec-carta', label: 'cartinha', aliases: ['carta', 'cartinha'] },
  { id: 'sec-fotos', label: 'fotos', aliases: ['fotos', 'fotografias'] },
  { id: 'sec-galeria', label: 'galeria', aliases: ['galeria'] },
  { id: 'sec-musica', label: 'música', aliases: ['musica', 'musicas', 'playlist', 'player de musica'] },
  { id: 'sec-museu', label: 'memórias', aliases: ['memorias', 'lembrancas', 'museu'] },
  { id: 'sec-casinha', label: 'Casinha', aliases: ['casinha', 'nossa casa'] },
  { id: 'sec-fantasia', label: 'fantasia', aliases: ['fantasia'] },
  { id: 'sec-calendario', label: 'calendário', aliases: ['calendario', 'datas'] },
  { id: 'sec-humor', label: 'humor', aliases: ['humor'] },
  { id: 'sec-sonhos', label: 'sonhos', aliases: ['sonhos'] },
  { id: 'sec-encontros', label: 'encontros', aliases: ['encontros', 'encontro', 'passeios'] },
  { id: 'sec-mural', label: 'mural', aliases: ['mural', 'recados', 'mensagens'] },
  { id: 'sec-localizacao', label: 'localização', aliases: ['localizacao', 'mapa'] },
  { id: 'sec-biblioteca', label: 'biblioteca', aliases: ['biblioteca', 'livros'] },
  { id: 'sec-jogos', label: 'jogos', aliases: ['jogos', 'arcade'] },
  { id: 'sec-album-memorias', label: 'álbum de memórias', aliases: ['album', 'album de fotos', 'album de memorias'] },
  { id: 'sec-cantinho', label: 'Cantinho', aliases: ['cantinho', 'cantinho da noite', 'lampiao'] },
  { id: 'sec-gatinhos', label: 'Gatinhos', aliases: ['gatinhos', 'gatos', 'gatinhas', 'pelagens dos gatos'] },
  { id: 'sec-avatares', label: 'Avatares', aliases: ['avatares', 'avatar', 'cuidados dos avatares'] },
  { id: 'sec-dados-locais', label: 'backup', aliases: ['backup', 'dados locais', 'dados salvos'] },
]);

function normalize(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsPhrase(text, phrase) {
  return (' ' + text + ' ').includes(' ' + phrase + ' ');
}

export function classifySiteAction(rawText) {
  const text = normalize(rawText).replace(/^(?:soso|pestinha|por favor)\s+/, '').trim();
  if (!text) return null;

  const googleSearchPrefix = rawText => {
    const source = String(rawText ?? '').trim().replace(/^(?:soso|pestinha)[,\s:.-]*/i, '');
    const prefixes = [
      /^(?:pesquisa|pesquisar|pesquise|procura|procurar|procure|busca|buscar|busque)\s+(?:no|na)\s+google(?:\s+(?:por|sobre|para))?(?:\s*[:,-]\s*|\s+)?(.*)$/i,
      /^(?:pesquisa|pesquisar|pesquise|procura|procurar|procure|busca|buscar|busque)\s+(.+?)\s+(?:no|na)\s+google$/i,
      /^(?:pesquisa|pesquisar|pesquise|procura|procurar|procure|busca|buscar|busque)\s+(?:sobre|a respeito de|acerca de|por)\s+(.+)$/i,
      /^(?:pesquisa|pesquisar|pesquise|procura|procurar|procure|busca|buscar|busque)\s+(.+)$/i,
    ];
    for (const pattern of prefixes) {
      const match = source.match(pattern);
      if (match) return String(match[1] || '').trim().replace(/^(?:sobre|a respeito de|acerca de|por|para)\s+/i, '').replace(/\s+/g, ' ').slice(0, 200);
    }
    return null;
  };
  const googleQuery = googleSearchPrefix(rawText);
  if (googleQuery !== null) {
    const restrictedTopic = /\b(?:armas?(?: de fogo)?|pistolas?|rifles?|fuzis?|municoes?|silenciadores?|explosivos?(?: caseiros?)?|bombas? caseiras?|molotov|fogos de artificio|dinamite|granadas?|facas? (?:tatica|de combate)|canivetes?|switchblades?|tasers?|socos ingles|spray de pimenta|pepper spray|drogas?|cocaina|crack|maconha|cannabis|cbd|thc|metanfetaminas?|mdma|ecstasy|heroina|opioides?|fentanil|vapes?|cigarros?(?: eletronicos?)?|nicotina|bebidas alcoolicas|cerveja|vinho|vodka|whisky|whiskey|cachaca|cassinos?|apostas?|betting|gambling|pornografia|conteudo sexual explicito|venenos?|pesticidas?|toxinas?|cianeto|materiais radioativos|esteroides)\b/;
    return restrictedTopic.test(normalize(googleQuery))
      ? { type: 'google_search_blocked' }
      : { type: 'google_search', query: googleQuery };
  }

  if (/^(?:guarda|salva|registre|registra)\b/.test(text)
      && /\b(?:isso|essa|esta|mensagem|frase|ultima mensagem|no caderno|na memoria)\b/.test(text)) {
    return { type: 'save_previous_message' };
  }

  if (((/^(?:faz|faca|manda|me da|dar)\b/.test(text)) && /\bcarinho\b/.test(text))
      || /^(?:carinho no pestinha|faz carinho em voce)\b/.test(text)) {
    return { type: 'pet', action: 'carinho' };
  }
  if (/^(?:(?:vamos|bora|quero|pode|vem)\s+)?brinc(?:ar|a)\b/.test(text) || /^brinca comigo\b/.test(text)) {
    return { type: 'pet', action: 'brincar' };
  }
  if (/^(?:vai descansar|descansa|dorme|vai dormir|tira um cochilo|pode descansar)\b/.test(text)) {
    return { type: 'pet', action: 'descansar' };
  }

  const opens = /^(?:abre|abrir|abra|mostra|mostre|vai para|vai pra|me leva para|me leva pra)\b/.test(text);
  if (opens) {
    if (/\b(?:quiz|perguntas)\b/.test(text)) return { type: 'home_tab', tab: 'quiz', label: 'quiz da Casinha' };
    if (/\b(?:pet da casinha|aba pet)\b/.test(text)) return { type: 'home_tab', tab: 'pet', label: 'pet da Casinha' };
    if (/\b(?:rpg da casinha|aba nossa casa|jogo da casinha)\b/.test(text)) return { type: 'home_tab', tab: 'rpg', label: 'Nossa Casa' };
    if (/\b(?:caderno do (?:soso|pestinha)|memorias do (?:soso|pestinha)|minhas memorias do (?:soso|pestinha))\b/.test(text)) {
      return { type: 'companion_tab', tab: 'memorias' };
    }
    if (/\b(?:cerebro|estatisticas do cerebro|aprendizado neural)\b/.test(text)) {
      return { type: 'companion_tab', tab: 'cerebro' };
    }
    if (/\b(?:conversa|chat do (?:soso|pestinha))\b/.test(text)) {
      return { type: 'companion_tab', tab: 'conversa' };
    }
  }

  const navigation = /^(?:abre|abrir|abra|mostra|mostre|vai para|vai pra|me leva para|me leva pra|quero ver|quero ir para|quero ir pra|entra em|entrar em|acessa|acessar|navega para|navega pra|pula para|pula pra)\b/.test(text);
  if (!navigation) return null;
  const target = TARGETS.find(item => item.aliases.some(alias => containsPhrase(text, alias)));
  return target ? { type: 'navigate', id: target.id, label: target.label } : null;
}

export function getSiteActionTargets() {
  return TARGETS.map(({ id, label }) => ({ id, label }));
}
