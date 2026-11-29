/*
 * Classificador comportamental leve e offline do Soso.
 *
 * Referência de taxonomia: SID — Synthetic Intent Dataset, Luigicfilho,
 * licença MIT. O SID reúne intenções multilíngues, inclusive português,
 * mas é sintético e voltado a atendimento. Não copiamos suas frases.
 * Os exemplos abaixo são exemplos bootstrap autorais em PT-BR, focados
 * na conversa do Nosso Tempo. Este classificador não é um LLM.
 */
const TRAINING_EXAMPLES = [
  ['oi pestinha', 'greeting'], ['oi tudo bem', 'greeting'], ['bom dia pestinha', 'greeting'], ['boa noite', 'greeting'], ['e ai como voce esta', 'greeting'], ['ola', 'greeting'], ['oi soso cheguei', 'greeting'], ['boa tarde meu bem', 'greeting'],
  ['obrigado pela ajuda', 'gratitude'], ['valeu mesmo', 'gratitude'], ['muito obrigado', 'gratitude'], ['brigada ajudou bastante', 'gratitude'], ['show valeu', 'gratitude'], ['agradeco pela explicacao', 'gratitude'], ['obrigada soso', 'gratitude'], ['valeu por explicar', 'gratitude'],
  ['nao entendi', 'confusion'], ['nao estou entendendo', 'confusion'], ['como assim', 'confusion'], ['fiquei perdido nessa parte', 'confusion'], ['isso ficou confuso para mim', 'confusion'], ['me perdi na explicacao', 'confusion'], ['pode explicar porque nao saquei', 'confusion'], ['nao peguei essa ideia', 'confusion'],
  ['isso nao funcionou', 'frustration'], ['nao era isso que eu pedi', 'frustration'], ['voce errou a resposta', 'frustration'], ['essa resposta esta errada', 'frustration'], ['nao gostei dessa resposta', 'frustration'], ['de novo nao deu certo', 'frustration'], ['continua dando erro', 'frustration'], ['isso me deixou frustrado', 'frustration'],
  ['agora funcionou', 'praise'], ['voce acertou', 'praise'], ['ficou muito bom', 'praise'], ['gostei dessa resposta', 'praise'], ['perfeito era isso', 'praise'], ['boa resposta', 'praise'], ['mandou bem', 'praise'], ['era exatamente o que eu precisava', 'praise'], ['mandou muito bem', 'praise'], ['mandou bem demais', 'praise'],
  ['hoje estou triste', 'sadness'], ['nao estou bem hoje', 'sadness'], ['estou desanimado', 'sadness'], ['estou meio para baixo', 'sadness'], ['tive um dia dificil', 'sadness'], ['estou abatida hoje', 'sadness'], ['meu dia foi pesado', 'sadness'],
  ['foi mal', 'apology'], ['desculpa', 'apology'], ['me desculpe por isso', 'apology'], ['perdao nao queria', 'apology'], ['peco desculpas', 'apology'], ['desculpa pela confusao', 'apology'], ['eu me enganei', 'apology'],
  ['me da um exemplo', 'request_example'], ['pode dar um exemplo', 'request_example'], ['mostra na pratica', 'request_example'], ['exemplifica para mim', 'request_example'], ['quero um caso concreto', 'request_example'], ['me mostra com numeros', 'request_example'], ['tem um exemplo simples', 'request_example'],
  ['explica de um jeito mais simples', 'request_simplify'], ['fala de outro jeito', 'request_simplify'], ['explica mais devagar', 'request_simplify'], ['usa palavras mais faceis', 'request_simplify'], ['explica como se eu fosse iniciante', 'request_simplify'], ['resume sem complicar', 'request_simplify'], ['traduz isso para linguagem simples', 'request_simplify'],
  ['continua falando sobre isso', 'request_details'], ['quero mais detalhes', 'request_details'], ['aprofunda esse assunto', 'request_details'], ['fala mais sobre esse tema', 'request_details'], ['explica melhor essa parte', 'request_details'], ['pode desenvolver mais', 'request_details'], ['quero entender isso a fundo', 'request_details'],
];

const STOP_WORDS = new Set([
  'a','o','as','os','um','uma','uns','umas','de','da','do','das','dos','em','no','na','nos','nas',
  'e','ou','que','qual','quem','para','por','com','eu','voce','me','te','isso','essa','esse',
  'foi','ser','estar','esta','estou','muito','mais','sobre','pra','pro','nessa',
]);

export function normalizeBehaviorText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function features(value) {
  const words = normalizeBehaviorText(value).split(' ').filter(Boolean);
  const result = [];
  for (let index = 0; index < words.length; index++) {
    const word = words[index];
    if (!STOP_WORDS.has(word) && (word.length > 1 || word === 'nao')) result.push('w:' + word);
    if (index > 0) result.push('b:' + words[index - 1] + '_' + word);
  }
  return result;
}

export function trainBehaviorModel(examples = TRAINING_EXAMPLES) {
  if (!Array.isArray(examples) || examples.length === 0) {
    throw new TypeError('O treinamento precisa de exemplos rotulados.');
  }
  const labels = new Map();
  const vocabulary = new Set();
  let totalDocuments = 0;
  for (const [text, label] of examples) {
    if (typeof text !== 'string' || typeof label !== 'string' || !text.trim() || !label.trim()) continue;
    if (!labels.has(label)) labels.set(label, { documents: 0, tokens: new Map(), totalTokens: 0 });
    const stats = labels.get(label);
    stats.documents++;
    totalDocuments++;
    for (const token of features(text)) {
      vocabulary.add(token);
      stats.tokens.set(token, (stats.tokens.get(token) || 0) + 1);
      stats.totalTokens++;
    }
  }
  if (!totalDocuments || !labels.size) throw new TypeError('Não há exemplos de treinamento válidos.');
  return Object.freeze({ labels, vocabularySize: vocabulary.size, totalDocuments });
}

const MODEL = trainBehaviorModel();

export function classifyBehavior(text, model = MODEL) {
  const tokens = features(text);
  if (!tokens.length) return { label: 'unknown', confidence: 0, margin: 0, scores: [] };
  const classes = [...model.labels.entries()];
  const scores = classes.map(([label, stats]) => {
    let score = Math.log(stats.documents / model.totalDocuments);
    for (const token of tokens) {
      const count = stats.tokens.get(token) || 0;
      score += Math.log((count + 1) / (stats.totalTokens + model.vocabularySize));
    }
    return { label, score };
  }).sort((a, b) => b.score - a.score);
  const max = scores[0].score;
  const exps = scores.map(item => Math.exp(item.score - max));
  const denominator = exps.reduce((sum, value) => sum + value, 0);
  const confidence = denominator ? exps[0] / denominator : 0;
  const second = exps.length > 1 ? exps[1] / denominator : 0;
  const margin = confidence - second;
  const reliable = confidence >= 0.32 && margin >= 0.08;
  const winningStats = model.labels.get(scores[0].label);
  const matchedTokens = tokens.filter((token) => winningStats.tokens.has(token));
  return {
    label: reliable ? scores[0].label : 'unknown',
    confidence,
    margin,
    scores: scores.slice(0, 3).map(item => item.label),
    evidence: { count: matchedTokens.length, tokens: [...new Set(matchedTokens)] },
  };
}

export function decideBehavior(text, model = MODEL, options = {}) {
  const result = classifyBehavior(text, model);
  const evidenceCount = result.evidence?.count || 0;
  const acceptConfidence = options.acceptConfidence ?? 0.5;
  const acceptMargin = options.acceptMargin ?? 0.12;
  const clarifyConfidence = options.clarifyConfidence ?? 0.2;
  const clarifyMargin = options.clarifyMargin ?? 0.03;
  const hasEvidence = evidenceCount >= (options.minimumEvidence ?? 1);
  let status = 'unknown';
  if (result.label !== 'unknown' && result.confidence >= acceptConfidence && result.margin >= acceptMargin && hasEvidence) {
    status = 'accepted';
  } else if (result.confidence >= clarifyConfidence && result.margin >= clarifyMargin && hasEvidence) {
    status = 'clarify';
  }
  return { ...result, status, label: status === 'accepted' ? result.label : 'unknown' };
}

export function getBehaviorModelStats() {
  return {
    examples: TRAINING_EXAMPLES.length,
    labels: MODEL.labels.size,
    vocabulary: MODEL.vocabularySize,
    source: 'SID taxonomy + exemplos autorais em PT-BR',
  };
}
