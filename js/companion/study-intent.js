/*
 * Intenções de estudo do Soso — classificador local, sem API.
 * Exemplos de treino são autorais e em português brasileiro.
 * A classificação ajuda a selecionar a apresentação, não inventa fatos.
 */
const EXAMPLES = [
  ['me explica fotossintese', 'explain'], ['pode explicar gravidade', 'explain'], ['fala sobre o ciclo da agua', 'explain'],
  ['me ensina como funciona a mitose', 'explain'], ['quero entender eletricidade', 'explain'], ['explica melhor essa materia', 'explain'],
  ['me fale a respeito de DNA', 'explain'], ['como funciona a respiracao celular', 'explain'], ['o que e energia cinetica', 'explain'],
  ['me explica de um jeito simples a isomeria', 'explain'], ['quero aprender sobre probabilidade', 'explain'], ['me conta sobre a revolucao industrial', 'explain'],
  ['faz um resumo da segunda guerra mundial', 'summary'], ['resume fotossintese', 'summary'], ['resuma o ciclo do nitrogenio', 'summary'],
  ['quero um resumo sobre democracia', 'summary'], ['resume essa materia em poucas palavras', 'summary'], ['faz uma sintese da mitose', 'summary'],
  ['me passa os pontos principais de ecossistema', 'summary'], ['resumo sobre ondas eletromagneticas', 'summary'], ['faz um resumo para estudar', 'summary'],
  ['me da um exemplo de porcentagem', 'example'], ['pode dar um exemplo pratico de gravidade', 'example'], ['mostra um exemplo de isomeria', 'example'],
  ['exemplifica a regra de tres', 'example'], ['quero ver na pratica a probabilidade', 'example'], ['me mostra um caso de cadeia alimentar', 'example'],
  ['faz um exemplo resolvido de equacao', 'example'], ['me de um exemplo do dia a dia', 'example'], ['exemplo de mitose', 'example'],
  ['desenha um esquema da fotossintese', 'diagram'], ['faz um mapa mental de biologia', 'diagram'], ['monta um fluxograma do ciclo da agua', 'diagram'],
  ['quero um desenho explicando o atomo', 'diagram'], ['mostra um esquema visual da cadeia alimentar', 'diagram'], ['faz um diagrama de algoritmo', 'diagram'],
  ['organiza em um mapa mental', 'diagram'], ['faz um esqueminha para estudar', 'diagram'], ['mostra os passos em um desenho', 'diagram'],
  ['compara mitose e meiose', 'compare'], ['qual a diferenca entre alcool e eter', 'compare'], ['compare energia solar e eolica', 'compare'],
  ['diferença entre massa e peso', 'compare'], ['coloca lado a lado democracia e ditadura', 'compare'], ['qual muda entre tempo e clima', 'compare'],
  ['quais as diferencas entre celula animal e vegetal', 'compare'], ['compara corrente e tensao', 'compare'], ['compara juros simples e compostos', 'compare'],
  ['pesquisa no google sobre astronomia', 'research'], ['procura fontes sobre aquecimento global', 'research'], ['quero pesquisar a historia do brasil', 'research'],
  ['abre uma pesquisa sobre energia renovavel', 'research'], ['busca informacoes sobre vacinas', 'research'], ['pesquise referencias de astronomia', 'research'],
  ['quero encontrar material sobre literatura', 'research'], ['pesquisa mais sobre esse conceito', 'research'],
  ['o que e a gravidade', 'question'], ['por que acontece um eclipse', 'question'], ['como ocorre a chuva', 'question'],
  ['qual e a funcao das mitocondrias', 'question'], ['quando ocorreu a independencia do brasil', 'question'], ['onde fica o nucleo da celula', 'question'],
  ['para que serve o DNA', 'question'], ['quem foi dom pedro primeiro', 'question'],
  ['oi pestinha', 'other'], ['obrigado pela ajuda', 'other'], ['vamos brincar', 'other'], ['boa noite', 'other'],
  ['estou triste hoje', 'other'], ['abre o cinema', 'other'], ['valeu', 'other'], ['tudo bem contigo', 'other'],
  ['me explica esse assunto desde o comeco', 'explain'], ['me ajuda a entender como acontece a fotossintese', 'explain'],
  ['pode falar um pouco de eletrons', 'explain'], ['quero compreender o que causa a chuva acida', 'explain'],
  ['me ensina esse conteudo passo a passo', 'explain'], ['explica o conceito de selecao natural', 'explain'],
  ['faz um resumo bem curto de ecologia', 'summary'], ['resume os principais pontos de genetica', 'summary'],
  ['sintetiza a explicacao sobre gravidade', 'summary'], ['quais sao as ideias centrais de iluminismo', 'summary'],
  ['me mostra outro exemplo de juros compostos', 'example'], ['da um exemplo cotidiano de inercia', 'example'],
  ['tem como ilustrar com uma situacao real', 'example'], ['um exemplo simples de cadeia alimentar', 'example'],
  ['faz um mapa de conceitos sobre celulas', 'diagram'], ['organiza esse tema num esquema', 'diagram'],
  ['monta um desenho mostrando as fases da lua', 'diagram'], ['quero visualizar as etapas de uma reacao', 'diagram'],
  ['me mostra o que muda entre atomos e moleculas', 'compare'], ['faz uma comparacao entre clima e tempo', 'compare'],
  ['coloca em paralelo as duas teorias', 'compare'], ['o que distingue fotossintese de respiracao celular', 'compare'],
  ['procura material de estudo sobre quimica organica', 'research'], ['acha fontes confiaveis sobre o sistema solar', 'research'],
  ['pesquisa a historia da energia eletrica', 'research'], ['busca informacoes para estudar geografia', 'research'],
  ['qual a importancia das mitocondrias', 'question'], ['o que acontece durante a meiose', 'question'],
  ['como a eletricidade chega nas casas', 'question'], ['por que a lua tem fases', 'question'],
];

const STOP = new Set([
  'a','o','as','os','um','uma','uns','umas','de','da','do','das','dos','em','no','na','nos','nas',
  'e','ou','que','qual','quais','quem','como','quando','onde','por','para','com','sem','sobre',
  'me','te','se','eu','voce','voces','ele','ela','isso','essa','esse','foi','era','ser','estar',
  'tem','tinha','mais','muito','muita','pouco','pouca','tambem','ja','ainda','nao','sim','aqui','ali',
  'la','pra','pro','ne','ta','to','quero','pode','faz','faca','meu','minha','meus','minhas',
]);

export function normalizeStudyText(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function tokenize(value) {
  return normalizeStudyText(value).split(' ').filter(word => word.length > 1 && !STOP.has(word));
}

function train(examples) {
  const classes = new Map();
  const vocabulary = new Set();
  let total = 0;
  for (const [text, label] of examples) {
    if (!text || !label) continue;
    if (!classes.has(label)) classes.set(label, { documents: 0, tokens: new Map(), totalTokens: 0 });
    const stats = classes.get(label);
    stats.documents++;
    total++;
    for (const token of tokenize(text)) {
      vocabulary.add(token);
      stats.tokens.set(token, (stats.tokens.get(token) || 0) + 1);
      stats.totalTokens++;
    }
  }
  return { classes, vocabularySize: vocabulary.size, total, examples: examples.length };
}

const MODEL = train(EXAMPLES);

function bayes(text) {
  const tokens = tokenize(text);
  if (!tokens.length) return { label: 'other', confidence: 0, margin: 0 };
  const scores = [...MODEL.classes.entries()].map(([label, stats]) => {
    let score = Math.log(stats.documents / MODEL.total);
    for (const token of tokens) score += Math.log(((stats.tokens.get(token) || 0) + 1) / (stats.totalTokens + MODEL.vocabularySize));
    return { label, score };
  }).sort((a, b) => b.score - a.score);
  const maximum = scores[0].score;
  const probabilities = scores.map(item => Math.exp(item.score - maximum));
  const sum = probabilities.reduce((total, value) => total + value, 0);
  const confidence = probabilities[0] / sum;
  const second = probabilities[1] ? probabilities[1] / sum : 0;
  return { label: scores[0].label, confidence, margin: confidence - second };
}

export function classifyStudyIntent(value) {
  const text = normalizeStudyText(value);
  if (!text) return { intent: 'other', confidence: 0, isStudyRequest: false };
  const explicit = [
    ['practice', /^(?:(?:soso|pestinha) )?(?:me )?(?:passa|passe|manda|mande|cria|crie|faz|faca|monta|monte|gera|gere|elabora|prepare|prepara|da|quero|preciso)\b.*\b(?:questao|questoes|exercicio|exercicios|simulado|quiz|teste seus conhecimentos)\b|^(?:questao|questoes|exercicio|exercicios|simulado|quiz)\b.*\b(?:de|sobre|para)\b/],
    ['research', /^(?:(?:soso|pestinha) )?(?:pesquisa|pesquisar|pesquise|procura|procurar|procure|busca|buscar|busque)\b/],
    ['diagram', /\b(?:desenha|desenhe|desenho|esquema|esqueminha|diagrama|fluxograma|mapa mental)\b/],
    ['compare', /\b(?:compara|compare|comparar|comparacao|diferenca entre|diferença entre|lado a lado|versus|vs)\b/],
    ['example', /\b(?:exemplo|exemplifica|exemplifique|na pratica|caso concreto)\b/],
    ['summary', /\b(?:resumo|resuma|resumir|sintese|sintetiza|pontos principais)\b/],
    ['explain', /\b(?:explica|explique|explicar|me ensina|ensina|ensine|fale sobre|fala sobre|me conta sobre|me fale sobre|aprender sobre|entender)\b/],
    ['question', /^(?:o que e|por que|como funciona|como ocorre|como acontece|qual e a funcao|para que serve|quem foi|quando ocorreu|onde fica)\b/],
  ];
  for (const [intent, pattern] of explicit) {
    if (pattern.test(text)) return { intent, confidence: 0.99, isStudyRequest: true };
  }
  const predicted = bayes(value);
  const isStudyRequest = predicted.label !== 'other' && predicted.confidence >= 0.38 && predicted.margin >= 0.09;
  return { intent: isStudyRequest ? predicted.label : 'other', confidence: predicted.confidence, isStudyRequest };
}

export function classifyStudyFollowUp(value) {
  const text = normalizeStudyText(value).replace(/[?!.]+$/g, '').trim();
  if (!text || text.length > 48) return null;
  const patterns = [
    ['repeat', /^(?:repete(?: isso| essa parte| esse trecho| essa explicacao)?|repita(?: isso| essa parte| esse trecho| essa explicacao)?|de novo|outra vez|fala de novo|pode repetir)$/],
    ['simplify', /^(?:(?:me )?(?:explica|explique)(?: isso)? (?:mais simples|mais facil|de forma simples|de um jeito mais simples|de maneira mais simples|de outro jeito|de outra forma|como se eu tivesse \d+ anos)|(?:(?:pode|consegue) )?(?:me )?(?:explicar|explica|explique)(?: isso)? (?:de outro jeito|de outra forma|mais simples|melhor|mais devagar)|(?:nao entendi|nao compreendi) (?:explica|explique)(?: isso)? (?:de outro jeito|de outra forma|mais simples|melhor)|(?:nao consegui acompanhar|nao estou acompanhando|nao acompanhei)(?: isso| essa explicacao| essa parte)?|(?:(?:pode|consegue) )?simplificar(?: isso)?|mais simples|simplifica(?: isso)?)$/],
    ['practice', /^(?:(?:faz|faca|cria|crie|monta|monte|prepara|prepare|me da|me de)(?: um| uma)? (?:quiz|teste|perguntas?)(?: disso| sobre isso)?|me testa|testa meu conhecimento|quiz disso|teste disso)$/],
    ['example', /^(?:(?:me )?(?:da|de|mostra) (?:mais um|mais uma|mais|outro|outros|um|uma) exemplos?(?: disso)?|mais (?:um )?exemplos?(?: disso)?|outro(?:s)? exemplos?(?: disso)?|mais na pratica|na pratica|pode mostrar na pratica|tem como mostrar na pratica)$/],
    ['summary', /^(?:(?:me )?(?:resume|resuma)(?: isso)?|faz um resumo(?: disso)?|faz outro resumo(?: disso)?|faz mais um resumo(?: disso)?|outro resumo(?: disso)?|mais detalhes resumidos)$/],
    ['diagram', /^(?:faz|monta|desenha) (?:um )?(?:esquema|diagrama|mapa mental)(?: disso)?$/],
    ['explain', /^(?:(?:e|entao) )?(?:continua|continue|continua daqui|continue daqui|fala mais|me conta mais|me fala mais|mais detalhes|detalha|aprofunda|me explica|explica melhor|me explica melhor|e onde|onde|e quando|quando|e quem|quem|e qual|qual|e como|como|e por que|por que|e depois|e antes)(?: isso)?$/],
  ];
  const match = patterns.find(([, pattern]) => pattern.test(text));
  return match ? { intent: match[0], confidence: 0.96, isStudyRequest: true, requiresContext: true } : null;
}

export function extractStudyTopic(value) {
  let text = normalizeStudyText(value);
  const prefixes = [
    /^(?:(?:soso|pestinha) )?(?:quiz|simulado|questoes|exercicios?)\s+(?:de|da|do|das|dos|sobre|para)\s*/,
    /^(?:(?:soso|pestinha) )?(?:me )?(?:passa|passe|da|de|faca|faz|monta|monte|cria|prepare)\s+(?:(?:uma|um)\s+)?(?:questao|exercicio|problema|simulado|teste|quiz)\s+(?:de|da|do|das|dos|sobre)?\s*/,
    /^(?:(?:soso|pestinha) )?(?:me )?(?:explica|explique|explicar|fala|fale|conta|conte|ensina|ensine)\s+(?:(?:um pouco )?sobre|a respeito de)?\s*/,
    /^(?:(?:soso|pestinha) )?(?:quero )?(?:aprender|entender|saber)\s+(?:mais )?(?:sobre|a respeito de)\s+/,
    /^(?:(?:soso|pestinha) )?(?:me )?(?:da|de|mostra|mostre)\s+(?:um )?exemplo(?: pratico)?\s+(?:de|sobre)?\s*/,
    /^(?:(?:soso|pestinha) )?(?:faz|faca|monta|monte|desenha|desenhe)\s+(?:um |uma )?(?:resumo|mapa mental|esquema|diagrama|fluxograma|desenho)?\s*(?:de|da|do|das|dos|sobre|para estudar)?\s*/,
    /^(?:(?:soso|pestinha) )?(?:resumo|resuma|resumir)\s+(?:de|da|do|das|sobre)?\s*/,
    /^(?:(?:soso|pestinha) )?(?:compara|compare|comparar|qual a diferenca entre|diferenca entre)\s*/,
    /^(?:(?:soso|pestinha) )?(?:pesquisa|pesquisar|pesquise|procura|procurar|procure|busca|buscar|busque)\s+(?:(?:no |na )?google\s+)?(?:sobre|por|para)?\s*/,
    /^(?:(?:soso|pestinha) )?(?:o que e|como funciona|como ocorre|como acontece|por que|qual e a funcao de|para que serve)\s+/,
  ];
  for (const pattern of prefixes) text = text.replace(pattern, '');
  return text.replace(/^(?:a|o|as|os|um|uma)\s+/, '').trim().slice(0, 120);
}

export function getStudyIntentStats() {
  return { examples: MODEL.examples, categories: MODEL.classes.size, vocabulary: MODEL.vocabularySize, mode: 'local-naive-bayes-plus-explicit-patterns' };
}
