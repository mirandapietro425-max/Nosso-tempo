/*
 * Recupera o assunto de uma pergunta anterior para interpretar continuações
 * curtas da conversa. Não gera fatos: apenas combina a pergunta anterior com
 * a continuação para que os mecanismos locais de busca possam reavaliar.
 *
 * Contrato de continuidade local (resolveLocalContinuity):
 *   { kind: 'continuation' | 'standalone',
 *     query: string,        // texto para os mecanismos LOCAIS (igual ao retorno de buildContextualQuestion)
 *     original: string,     // fala atual do usuário, apenas aparada
 *     anchor: string|null,  // pergunta anterior usada como âncora (<= 220 chars); null se standalone
 *     reason: string }      // código estável da decisão (ver CONTINUITY_REASONS)
 *
 * Garantias: a âncora vem só de mensagens do usuário já presentes na sessão (nunca de memórias,
 * correções ou respostas do Soso); a função é pura, não altera a entrada e não faz rede.
 * Uma continuação NÃO é conhecimento novo: é só a pergunta anterior reaproveitada para a busca.
 */
export const CONTINUITY_REASONS = Object.freeze([
  'follow-up-resolved', 'empty', 'too-long', 'not-follow-up', 'no-anchor', 'anchor-expired',
  'anchor-greeting', 'anchor-command', 'self-contained',
]);
export const CONTINUITY_TTL_MS = 30 * 60 * 1000;
const ANCHOR_MAX = 220;
const FOLLOW_UP = /^(?:e\s+)?(?:quando|onde|quem|qual|quais|como|antes|depois|continua|continue|mais|me conta mais|fala mais|me explica|explica|me fala|fala|me conta|conta|me mostra|mostra|me da um exemplo|da um exemplo|me da outro exemplo|me mostra outro exemplo|me da um resumo|resume|resuma|simplifica|repete|repita|de novo|outra vez|fala de novo|pode repetir|mais simples|explica mais simples|explica isso mais simples|me explica mais simples|faz um quiz disso|faz um quiz sobre isso|me faz um quiz disso|quiz disso|me testa|testa meu conhecimento|faz um desenho|desenha|faz um esquema|detalha|mais detalhes|por que|e ai|e sobre isso|isso|essa parte|aquele|aquela)(?:\b|\s|[?!.,])/i;
const GENERIC_FOLLOW_UP = /^(?:e\s+)?(?:quando foi|onde foi|quem foi|qual deles|qual delas|e antes|e depois|continua|continue|me conta mais|fala mais|me explica isso(?: de novo| melhor| de outro jeito)?|explica isso(?: de novo| melhor| de outro jeito)?|me explica melhor isso|me fala mais|me fala mais sobre isso|me conta sobre isso|me da um exemplo(?: disso)?|me da outro exemplo|me mostra outro exemplo|me mostra outro exemplo disso|me mostra um exemplo|mais um exemplo|da um exemplo|me da um resumo|resume isso|resuma isso|simplifica isso|repete|repete isso|repita|repita isso|de novo|outra vez|fala de novo|pode repetir|mais simples|explica mais simples|explica isso mais simples|me explica mais simples|me explica isso mais simples|simplifica|faz um quiz disso|faz um quiz sobre isso|me faz um quiz disso|quiz disso|me testa|testa meu conhecimento|faz um desenho disso|desenha isso|faz um esquema disso|mais detalhes|por que|e sobre isso|essa parte|isso|e onde|e quando|e quem|e qual)[?!.,\s]*$/i;

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function resolveLocalContinuity(messages, question, { now = Date.now(), ttlMs = CONTINUITY_TTL_MS } = {}) {
  const current = String(question || '').trim();
  const standalone = reason => ({ kind: 'standalone', query: current, original: current, anchor: null, reason });
  const normalized = normalize(current);
  if (!current) return standalone('empty');
  if (normalized.length > 64) return standalone('too-long');
  if (!FOLLOW_UP.test(normalized)) return standalone('not-follow-up');
  const turns = (Array.isArray(messages) ? messages : [])
    .filter(message => message && message.role === 'user' && !message.pending && String(message.text || '').trim());
  let previousIndex = turns.length - 1;
  if (previousIndex >= 0 && normalize(turns[previousIndex].text) === normalized) previousIndex--;
  while (previousIndex >= 0 && GENERIC_FOLLOW_UP.test(normalize(turns[previousIndex].text))) previousIndex--;
  const previous = turns[previousIndex];
  const previousText = String(previous?.text || '').trim();
  if (previousText.length < 5 || normalize(previousText) === normalized) return standalone('no-anchor');
  const previousTime = Number(previous?.time ?? previous?.ts ?? previous?.createdAt);
  if (Number.isFinite(previousTime) && previousTime > 0
      && (Number(now) - previousTime > Math.max(0, Number(ttlMs) || 0) || previousTime - Number(now) > 5 * 60 * 1000)) {
    return standalone('anchor-expired');
  }
  // Evita concatenar saudações, comandos de controle ou um tema já encerrado.
  if (/^(oi|ola|bom dia|boa tarde|boa noite|para|fica quietinho|agora nao)$/i.test(normalize(previousText))) return standalone('anchor-greeting');
  if (/^(abre|abrir|abra|mostra|mostre|pesquisa|pesquisar|pesquise|procura|procurar|procure|busca|buscar|busque|toca|adiciona|remove|pausa|continua a musica|vai para|vai pra)\b/.test(normalize(previousText))) return standalone('anchor-command');
  const isGeneric = GENERIC_FOLLOW_UP.test(normalized) || normalized.split(' ').length <= 3;
  if (!isGeneric) return standalone('self-contained');
  const anchor = previousText.slice(0, ANCHOR_MAX);
  return { kind: 'continuation', query: `${anchor} — continuação: ${current}`, original: current, anchor, reason: 'follow-up-resolved' };
}

export function buildContextualQuestion(messages, question, options) {
  return resolveLocalContinuity(messages, question, options).query;
}
