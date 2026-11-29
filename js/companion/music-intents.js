/* Classificador conservador de comandos musicais do Soso.
 * Perguntas e frases explicativas não executam ações no player.
 */
function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}
const QUESTION_START = /^(como|qual|quais|o que|oq|por que|porque|quando|onde|me explica|me explicar|me diz|me dizer|me conta|me contar|me fala|me falar|me ensina|me ensinar|me ajuda|me ajudar|explica|explique|conta|fala|ensina|ajuda|pode explicar|pode me explicar|sabe me dizer|quero saber|queria saber|quero entender|nao entendi|nao sei|gostaria de saber|uma pergunta|pergunta sobre)\b/;
const VERBS = /^(adiciona|adicionar|coloca|colocar|bota|botar|inclui|incluir|toca|tocar|reproduz|reproduzir|pesquisa|pesquisar|procura|procurar|busca|buscar|remove|remover|exclui|excluir|pausa|pausar|continua|continuar|retoma|retomar|proxima|proximo|avanca|volta|anterior)\b/;
const ADD_VERBS = /\b(adiciona|adicionar|inclui|incluir)\b/;
const PLACEMENT_VERBS = /\b(coloca|colocar|bota|botar)\b/;
const PLAY_VERBS = /\b(toca|tocar|reproduz|reproduzir)\b/;
function extractQuery(raw) {
  let query = String(raw || '').trim().replace(/^(?:ei\s+)?soso\b[,: ]*/i, '');
  query = query.replace(/^(?:por favor[, ]*)?/i, '');
  query = query.replace(/^(?:pode|poderia)\s+/i, '');
  query = query.replace(/^(?:adiciona|adicionar|coloca|colocar|bota|botar|inclui|incluir|toca|tocar|reproduz|reproduzir|pesquisa|pesquisar|procura|procurar|busca|buscar|remove|remover|exclui|excluir)\b/i, '');
  query = query.replace(/^\s*(?:e\s+)?(?:adiciona|adicionar|coloca|colocar|bota|botar|inclui|incluir|toca|tocar|reproduz|reproduzir)\b/i, '');
  query = query.replace(/\s+(?:(?:e|tambem)\s+)?(?:pra|para)\s+(?:eu\s+)?(?:tocar|ouvir|reproduzir)(?:\s+(?:agora|ai|aqui))?\s*$/i, '');
  query = query.replace(/\s+e\s+(?:toca|toque|tocar|reproduz|reproduza|reproduzir)(?:\s+(?:agora|a[ií]|aqui))?\s*$/i, '');
  query = query.replace(/\b(?:na playlist|no playlist|a playlist|à playlist|para a playlist|na fila|sem tocar|e tocar|e reproduzir|e adicionar|por favor|pra mim|para mim)\b/gi, ' ');
  query = query.replace(/^\s*(?:qualquer|alguma|algum|uma|um)\s+(?:m[uú]sica|faixa|can[cç][aã]o)\s+(?:do|da|de)\s+/i, '');
  query = query.replace(/^\s*(?:qualquer|alguma|algum|uma|um)\s+(?:do|da|de)\s+/i, '');
  query = query.replace(/^\s*(?:algo|qualquer coisa|qualquer faixa|alguma coisa)\s+(?:do|da|de)\s+(?:(?:cantor|cantora|artista|banda)\s+)?/i, '');
  query = query.replace(/^\s*(?:m[uú]sicas?|faixas?|can[cç][oõ]es?)\s+(?:do|da|de)\s+/i, '');
  query = query.replace(/^\s*(?:do|da|de)\s+(?:(?:cantor|cantora|artista|banda)\s+)?/i, '');
  query = query.replace(/^\s*(?:(?:a[ií]|aqui|ali|por favor|pra mim|para mim)\s+)+/i, '');
  query = query.replace(/^\s*(?:(?:a|o|uma|um)\s+)?(?:m[uú]sica|faixa|can[cç][aã]o)\s+/i, '');
  query = query.replace(/^(?:um|uma)\s+/i, '');
  query = query.replace(/\s+(?:por favor|agora)\s*$/i, '');
  return query.replace(/^[\s,:-]+|[\s,?!.-]+$/g, '').replace(/\s+/g, ' ').trim();
}
export function classifyMusicIntent(input) {
  const original = String(input || '').trim();
  const text = normalize(original);
  const commandText = original.replace(/^\s*(?:ei\s+)?soso\b[,: ]*/i, '');
  const normalizedCommand = normalize(commandText);
  const commandLead = normalizedCommand.replace(/^(?:por favor|por gentileza|pode|poderia)\s+/, '');
  const questionPunctuation = /[?？]/.test(original);
  if (!text || questionPunctuation || QUESTION_START.test(normalizedCommand) || !VERBS.test(commandLead)) return null;
  const command = text.replace(/^(?:ei )?soso\s*/, '');
  if (/^(pausa|pausar)( a)?( musica)?$/.test(command)) return { type: 'pause' };
  if (/^(continua|continuar|retoma|retomar)( a)?( musica)?$/.test(command)) return { type: 'resume' };
  if (/^(proxima|proximo|avanca)( musica)?$/.test(command)) return { type: 'next' };
  if (/^(anterior|volta)( a)?( musica)?$/.test(command)) return { type: 'previous' };
  const queueDestination = /\b(?:na playlist|no playlist|na fila)\b/.test(normalizedCommand);
  const explicitAdd = ADD_VERBS.test(normalizedCommand) || queueDestination;
  // No uso coloquial, “bota X” quer dizer “coloca para tocar”; só vira adição
  // quando a pessoa menciona playlist/fila ou combina explicitamente as ações.
  const colloquialPlay = /\b(?:bota|botar|coloca|colocar)\b/.test(normalizedCommand) && !queueDestination;
  const hasPlay = PLAY_VERBS.test(normalizedCommand) || colloquialPlay;
  const placement = PLACEMENT_VERBS.test(normalizedCommand);
  const combinedPlacement = placement && hasPlay && /\b(?:e|depois|tambem)\b.*\b(?:toca|tocar|reproduz|reproduzir)\b/.test(normalizedCommand);
  const hasAdd = explicitAdd || (placement && combinedPlacement);
  const hasSearch = /\b(pesquisa|pesquisar|procura|procurar|busca|buscar)\b/.test(text);
  const hasRemove = /\b(remove|remover|exclui|excluir)\b/.test(text);
  if (hasRemove) return { type: 'remove', query: extractQuery(original) };
  if (hasSearch) return { type: 'search', query: extractQuery(original) };
  if (hasAdd || hasPlay) return { type: 'track', actions: [...(hasAdd ? ['add'] : []), ...(hasPlay ? ['play'] : [])], query: extractQuery(original) };
  return null;
}
export function parseMusicChoice(input, total) {
  const text = normalize(input);
  const match = text.match(/^(?:a\s+)?(primeira|primeiro|segunda|segundo|terceira|terceiro|quarta|quarto|quinta|quinto|ultima|ultimo|[1-5])(?:\s+(?:musica|opcao|resultado))?$/);
  if (!match) return null;
  const words = { primeira: 1, primeiro: 1, segunda: 2, segundo: 2, terceira: 3, terceiro: 3, quarta: 4, quarto: 4, quinta: 5, quinto: 5, ultima: total, ultimo: total };
  const index = Number(match[1]) || words[match[1]];
  return Number.isInteger(index) && index >= 1 && index <= total ? index - 1 : null;
}
