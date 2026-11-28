import { makeSourceTrailMaterial } from './educational-sources.js';

/*
 * Recuperação de conhecimento do Radar EEAR + fontes Wikimedia abertas.
 * Não treina pesos de LLM: recupera fontes, seleciona trechos e usa o feedback
 * do Mural para ajustar quais assuntos/fontes aparecem primeiro.
 */
const RAW_ROOT = 'https://raw.githubusercontent.com/mirandapietro425-max/radar-eear/main/public/content/';
const RAW_QUESTIONS_ROOT = 'https://raw.githubusercontent.com/mirandapietro425-max/radar-eear/main/public/questions/';
const GITHUB_ROOT = 'https://github.com/mirandapietro425-max/radar-eear/blob/main/public/content/';
const QUESTIONS_GITHUB_ROOT = 'https://github.com/mirandapietro425-max/radar-eear/blob/main/public/questions/';
const MAX_QUERY = 140;
const MAX_DOC_CHARS = 180000;
const DOCS = Object.freeze([
  { id:'radar:physics:kinematics', title:'Física — Cinemática', path:'fisica/fis-cinematica.md', terms:['cinematica','movimento','mru','mruv','velocidade media','aceleracao','queda livre','movimento circular'], related:['Física — Dinâmica','Física — Energia','Matemática — Álgebra'] },
  { id:'radar:physics:dynamics', title:'Física — Dinâmica', path:'fisica/fis-dinamica.md', terms:['dinamica','leis de newton','forca','peso','atrito','inercia','impulso','quantidade de movimento'], related:['Física — Cinemática','Física — Energia','Física — Fluidos'] },
  { id:'radar:physics:electricity', title:'Física — Eletricidade', path:'fisica/fis-eletrica.md', terms:['eletricidade','corrente eletrica','tensao','resistencia','lei de ohm','circuito','potencia eletrica'], related:['Física — Energia','Física — Ondas'] },
  { id:'radar:physics:energy', title:'Física — Energia', path:'fisica/fis-energia.md', terms:['energia','trabalho','potencia','energia cinetica','energia potencial','conservacao'], related:['Física — Dinâmica','Física — Termologia','Física — Eletricidade'] },
  { id:'radar:physics:fluids', title:'Física — Fluidos', path:'fisica/fis-fluidos.md', terms:['fluidos','hidrostatica','pressao','densidade','empuxo','pascal','arquimedes','vazao'], related:['Física — Dinâmica','Física — Energia'] },
  { id:'radar:physics:waves', title:'Física — Ondas', path:'fisica/fis-ondas.md', terms:['ondas','ondulatoria','frequencia','amplitude','comprimento de onda','som','luz','interferencia','difracao'], related:['Física — Eletricidade','Física — Termologia'] },
  { id:'radar:physics:thermal', title:'Física — Termologia', path:'fisica/fis-termica.md', terms:['termologia','calor','temperatura','termometria','dilatacao','termodinamica','gas ideal'], related:['Física — Energia','Física — Fluidos'] },
  { id:'radar:math:algebra', title:'Matemática — Álgebra', path:'matematica/mat-algebra.md', terms:['algebra','equacao','polinomio','fatoracao','inequacao','sistema linear','raizes'], related:['Matemática — Progressões','Matemática — Estatística','Física — Cinemática'] },
  { id:'radar:math:analytic', title:'Matemática — Geometria Analítica', path:'matematica/mat-analytic.md', terms:['geometria analitica','plano cartesiano','reta','circunferencia','distancia entre pontos','ponto medio'], related:['Matemática — Geometria','Matemática — Álgebra'] },
  { id:'radar:math:geometry', title:'Matemática — Geometria', path:'matematica/mat-geometria.md', terms:['geometria','triangulo','poligono','area','perimetro','semelhanca','teorema de tales','pitagoras'], related:['Matemática — Geometria Analítica','Matemática — Trigonometria','Matemática — Geometria Espacial'] },
  { id:'radar:math:progressions', title:'Matemática — Progressões', path:'matematica/mat-progressions.md', terms:['progressao','progressao aritmetica','progressao geometrica','pa','pg','sequencia numerica'], related:['Matemática — Álgebra','Matemática — Estatística'] },
  { id:'radar:math:spatial', title:'Matemática — Geometria Espacial', path:'matematica/mat-spatial.md', terms:['geometria espacial','volume','prisma','piramide','cilindro','cone','esfera','poliedro'], related:['Matemática — Geometria','Matemática — Geometria Analítica'] },
  { id:'radar:math:statistics', title:'Matemática — Estatística e Probabilidade', path:'matematica/mat-stats.md', terms:['estatistica','probabilidade','media','mediana','moda','desvio padrao','variancia','amostra'], related:['Matemática — Álgebra','Matemática — Progressões'] },
  { id:'radar:math:trigonometry', title:'Matemática — Trigonometria', path:'matematica/mat-trig.md', terms:['trigonometria','trigonometrica','seno','cosseno','tangente','arco','angulo','triangulo retangulo'], related:['Matemática — Geometria','Matemática — Geometria Analítica'] },
  { id:'radar:portuguese:agreement', title:'Português — Concordância', path:'portugues/pt-concordancia.md', terms:['concordancia','concordancia verbal','concordancia nominal','sujeito e verbo'], related:['Português — Sintaxe','Português — Regência','Português — Gramática'] },
  { id:'radar:portuguese:grammar', title:'Português — Gramática', path:'portugues/pt-gramatica.md', terms:['gramatica','classes gramaticais','substantivo','adjetivo','verbo','pronome','adverbio','preposicao'], related:['Português — Sintaxe','Português — Concordância','Português — Ortografia'] },
  { id:'radar:portuguese:reading', title:'Português — Leitura e Interpretação', path:'portugues/pt-leitura.md', terms:['interpretacao de texto','leitura','compreensao textual','inferencia','ideia principal','genero textual'], related:['Português — Semântica','Português — Gramática'] },
  { id:'radar:portuguese:spelling', title:'Português — Ortografia', path:'portugues/pt-ortografia.md', terms:['ortografia','acentuacao','hifen','grafia','por que','porque','porquê'], related:['Português — Gramática','Português — Semântica'] },
  { id:'radar:portuguese:regency', title:'Português — Regência', path:'portugues/pt-regencia.md', terms:['regencia','regencia verbal','regencia nominal','crase','preposicao exigida'], related:['Português — Concordância','Português — Sintaxe'] },
  { id:'radar:portuguese:semantics', title:'Português — Semântica', path:'portugues/pt-semantica.md', terms:['semantica','sinonimo','antonimo','polissemia','ambiguidade','denotacao','conotacao','figura de linguagem'], related:['Português — Leitura e Interpretação','Português — Gramática'] },
  { id:'radar:portuguese:syntax', title:'Português — Sintaxe', path:'portugues/pt-sintaxe.md', terms:['sintaxe','sujeito','predicado','objeto direto','objeto indireto','adjunto adverbial','periodo composto','termos da oracao'], related:['Português — Concordância','Português — Regência','Português — Gramática'] },
  { id:'radar:english:connectors', title:'Inglês — Connectors', path:'ingles/en-connectors.md', terms:['connectors','conectivos em ingles','linking words','however','therefore','although','because','despite'], related:['Inglês — Reading','Inglês — Tenses'] },
  { id:'radar:english:modals', title:'Inglês — Modal Verbs', path:'ingles/en-modals.md', terms:['modal verbs','verbos modais','can','could','may','might','must','should','would'], related:['Inglês — Tenses','Inglês — Vocabulary'] },
  { id:'radar:english:pronouns', title:'Inglês — Pronouns', path:'ingles/en-pronouns.md', terms:['pronouns','pronomes em ingles','personal pronouns','possessive pronouns','relative pronouns','reflexive pronouns'], related:['Inglês — Grammar','Inglês — Reading'] },
  { id:'radar:english:reading', title:'Inglês — Reading', path:'ingles/en-reading.md', terms:['reading','reading comprehension','interpretacao em ingles','text comprehension','skimming','scanning'], related:['Inglês — Vocabulary','Inglês — Connectors'] },
  { id:'radar:english:reported', title:'Inglês — Reported Speech', path:'ingles/en-reported.md', terms:['reported speech','discurso indireto','indirect speech','direct speech'], related:['Inglês — Tenses','Inglês — Pronouns'] },
  { id:'radar:english:tenses', title:'Inglês — Tenses', path:'ingles/en-tenses.md', terms:['tenses','tempos verbais em ingles','present simple','past simple','present perfect','future','verb tense'], related:['Inglês — Modal Verbs','Inglês — Reported Speech'] },
  { id:'radar:english:vocabulary', title:'Inglês — Vocabulary', path:'ingles/en-vocabulary.md', terms:['vocabulary','vocabulario','false cognates','false friends','cognatos','phrasal verbs'], related:['Inglês — Reading','Inglês — Connectors'] },
  { id:'radar:bible:index', title:'Bíblia — Índice de livros e fontes', path:'biblia/INDEX.md', terms:['biblia','testamento','tanakh','torah','genesis','gênesis','exodo','êxodo','levitico','numeros','deuteronomio','josue','juizes','samuel','cronicas','salmos','proverbios','eclesiastes','isaias','isaías','jeremias','ezequiel','daniel','mateus','marcos','lucas','joao','atos','romanos','corintios','apocalipse','versiculo','capitulo'], related:['História — Formação dos cânones','Apócrifos e deuterocanônicos','Antigo Oriente Próximo'] },
  { id:'radar:bible:apocrypha', title:'Apócrifos e deuterocanônicos — Índice', path:'apocrifos/INDEX.md', terms:['apocrifos','deuterocanonicos','enoque','jubileus','tobias','judite','sabedoria','siracida','baruc','macabeus','septuaginta','evangelho de tome'], related:['Bíblia — Índice de livros e fontes','História — Formação dos cânones'] },
  { id:'radar:bible:history', title:'História — Formação dos cânones bíblicos', path:'historia/contexto_historico_canones_biblicos.md', terms:['canone biblico','formacao do canon','septuaginta','tanakh','texto massoretico','manuscritos do mar morto','qumran','apocrifos','deuterocanonicos'], related:['Bíblia — Índice de livros e fontes','Apócrifos e deuterocanônicos'] },
  { id:'radar:library:rights', title:'Biblioteca — Catálogo e direitos dos livros', path:'referencias/livros_direitos.md', terms:['livro','livros','romance','autor','literatura','filosofia','dom casmurro','machado de assis','confissoes','santo agostinho','aristoteles','platao','paulo freire','milton santos','hannah arendt','foucault','newton','darwin','nietzsche','locke','pascal'], related:['Biblioteca — Catálogo de acesso','Português — Leitura e Interpretação'] },
  { id:'radar:library:catalog', title:'Biblioteca — Catálogo de acesso', path:'referencias/acesso_livros_catalogos.md', terms:['catalogo de livros','biblioteca','emprestimo de livros','open library','internet archive','dominio publico'], related:['Biblioteca — Catálogo e direitos dos livros'] },
  { id:'radar:fab:sources', title:'EEAR/FAB — Fontes oficiais verificadas', path:'referencias/fontes_eear_fab_verificadas.md', terms:['eear','fab','forca aerea','edital','cfs','concurso eear','prova eear'], related:['Física — Cinemática','Matemática — Álgebra','Português — Gramática','Inglês — Reading'] },
]);

const STOP = new Set(['a','o','as','os','um','uma','uns','umas','de','da','do','das','dos','em','no','na','nos','nas','e','ou','que','qual','quais','quem','como','quando','onde','por','para','com','sem','sobre','me','te','se','eu','voce','voces','isso','essa','esse','foi','era','ser','estar','tem','tinha','mais','muito','muita','pouco','pouca','tambem','ja','ainda','nao','sim','aqui','ali','la','pra','pro','ne','ta','to','quero','pode','faz','faca','explica','explique','explicar','ensina','ensine','ensinar','fala','fale','conta','conte','mostra','mostre','resumo','resuma','resume','meu','minha','meus','minhas','tal','coisa','assunto','tema','conteudo','materia']);
const memoryCache = new Map();

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();
}
function tokens(value) {
  return normalize(value).split(' ').filter(word => word.length > 1 && !STOP.has(word));
}
function topicFromQuestion(question) {
  // O prefixo de comando precisa casar com e sem acento ("questão"/"questao"): sem isso o
  // comando inteiro vira "tópico" e palavras como "passa" pontuam em enunciados que não têm
  // relação com o assunto. A saída continua acentuada para não alterar a consulta à Wikimedia.
  return String(question || '').normalize('NFC')
    .replace(/^(?:me\s+)?(?:passa|passe|d[aá]|de|fa[cç]a|faz|monta|monte|cria|prepare)\s+(?:(?:uma|um)\s+)?(?:quest(?:ao|ão)|exerc[ií]cio|problema|simulado|teste|quiz)\s+(?:de|da|do|das|dos|sobre)?\s*/i, '')
    .replace(/^(?:me\s+)?(?:explica|explique|ensina|ensine|fala|fale|conta|conte|mostra|mostre|resume|resuma|pesquisa|pesquise|quero\s+aprender|me\s+ensina)\s+/i, '')
    .replace(/[?!.,]+$/g, '').trim().slice(0, MAX_QUERY);
}
function scoreDocument(question, doc, preferences) {
  const q = normalize(question);
  const qTokens = new Set(tokens(question));
  let score = 0;
  for (const term of doc.terms) {
    const normalized = normalize(term);
    if (normalized && (' ' + q + ' ').includes(' ' + normalized + ' ')) score += 1.7 + Math.min(normalized.length / 22, 1.2);
    else {
      const termTokens = tokens(term);
      if (termTokens.length && termTokens.every(token => qTokens.has(token))) score += 1.1;
    }
  }
  const preference = Number(preferences?.[doc.id]);
  if (Number.isFinite(preference)) score += Math.max(-2, Math.min(2, preference)) * 0.22;
  return score;
}
function cleanMarkdown(value) {
  return String(value || '').replace(/^\uFEFF/, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
    .replace(/<https?:\/\/[^>]+>/g, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/^\s*\|?[\s:-]+\|[\s|:-]*$/gm, ' ')
    .replace(/[\x60*_~>#]/g, ' ').replace(/^\s*[-+]\s+/gm, '• ')
    .replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}
function markdownSections(markdown) {
  const sections = [];
  let heading = 'Introdução';
  let lines = [];
  const push = () => {
    const text = cleanMarkdown(lines.join('\n'));
    if (text.length > 35) sections.push({ heading, text });
    lines = [];
  };
  for (const line of String(markdown || '').split('\n')) {
    const match = line.match(/^#{1,4}\s+(.+)$/);
    if (match) { push(); heading = cleanMarkdown(match[1]); }
    else lines.push(line);
  }
  push();
  return sections;
}
function rankSections(question, sections) {
  const queryTokens = [...new Set(tokens(question))];
  const query = normalize(question);
  return sections.map((section, index) => {
    const heading = normalize(section.heading);
    const body = normalize(section.text);
    let score = 0;
    for (const token of queryTokens) {
      if (heading.includes(token)) score += 2.4;
      if (body.includes(token)) score += 1;
    }
    if (heading.includes('explicacao curta') || heading.includes('conceitos fundamentais')) score += 0.4;
    if (/exemplo|exercicio|questao/.test(heading)) score += 0.25;
    if (query.length > 6 && body.includes(query)) score += 4;
    return { ...section, score, index };
  }).filter(section => section.score > 0).sort((a,b) => b.score-a.score || a.index-b.index);
}
async function loadRawDocument(doc, fetcher) {
  if (memoryCache.has(doc.path)) return memoryCache.get(doc.path);
  const pending = (async () => {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timeout = controller ? setTimeout(() => controller.abort(), 9000) : null;
    try {
      const response = await fetcher(RAW_ROOT + doc.path, {
        method: 'GET', mode: 'cors', credentials: 'omit', cache: 'force-cache', signal: controller?.signal,
      });
      if (!response?.ok) throw new Error('Fonte do Radar indisponível (HTTP ' + (response?.status || 0) + ').');
      const text = await response.text();
      if (!text || text.length > MAX_DOC_CHARS) throw new Error('Material do Radar vazio ou acima do limite de leitura.');
      return text;
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  })();
  memoryCache.set(doc.path, pending);
  try {
    const content = await pending;
    memoryCache.set(doc.path, content);
    return content;
  } catch (error) {
    memoryCache.delete(doc.path);
    throw error;
  }
}
function materialFromDocument(question, doc, markdown) {
  const ranked = rankSections(question, markdownSections(markdown));
  if (!ranked.length) return null;
  const best = ranked[0];
  const summary = best.text.slice(0, 1700);
  const next = ranked.find(section => section.heading !== best.heading && section.text !== best.text);
  const exampleSection = ranked.find(section => /exemplo|aplicacao|exercicio/i.test(section.heading));
  const detail = next ? (next.heading + ': ' + next.text).slice(0, 900) : '';
  const example = exampleSection && exampleSection.text !== best.text ? exampleSection.text.slice(0, 700) : '';
  if (summary.length < 70) return null;
  return {
    intent: 'explain', title: doc.title + (best.heading !== 'Introdução' ? ' · ' + best.heading : ''),
    summary, example, detail,
    diagram: { type: 'outline', title: 'Mapa de estudo — tópicos do Radar EEAR', nodes: [
      { label: 'Assunto', detail: doc.title },
      { label: best.heading || 'Ideia principal', detail: summary.slice(0, 260) },
      { label: 'Próxima conexão', detail: (doc.related || []).slice(0, 3).join(' · ') || 'Consulte a fonte para aprofundar.' },
    ]},
    source: 'Radar EEAR · guia de estudo do repositório',
    sourceUrl: GITHUB_ROOT + doc.path,
    topicIds: [doc.id], relatedTopics: (doc.related || []).slice(0, 4),
  };
}
function extractTableRows(markdown) {
  return String(markdown || '').split('\n').filter(line => /^\s*\|/.test(line) && !/^\s*\|[\s:-]+\|/.test(line));
}
function findLinkedUrl(row) {
  return String(row || '').match(/\[[^\]]+\]\((https?:\/\/[^)]+)\)/i)?.[1] || '';
}
const QUESTION_PACK_DOCS = DOCS.filter(doc =>
  ['radar:physics:', 'radar:math:', 'radar:portuguese:', 'radar:english:'].some(prefix => doc.id.startsWith(prefix))
);

async function loadQuestionPack(doc, fetcher) {
  const relativePath = doc.path.replace(/\.md$/, '.json');
  const cacheKey = 'question-pack:' + relativePath;
  if (memoryCache.has(cacheKey)) return memoryCache.get(cacheKey);
  const pending = (async () => {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timeout = controller ? setTimeout(() => controller.abort(), 9000) : null;
    try {
      const response = await fetcher(RAW_QUESTIONS_ROOT + relativePath, {
        method:'GET', mode:'cors', credentials:'omit', cache:'force-cache', signal:controller?.signal,
      });
      if (!response?.ok) throw new Error('Pacote de questões indisponível.');
      const raw = await response.text();
      if (!raw || raw.length > 100000) throw new Error('Pacote de questões vazio ou acima do limite.');
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error('Formato do pacote de questões inválido.');
      return parsed.filter(item =>
        item && item.origin === 'autoral/similar' &&
        item.contentId && item.prompt && Array.isArray(item.options) &&
        Number.isInteger(item.answer) && item.answer >= 0 && item.answer < item.options.length &&
        typeof item.explanation === 'string'
      ).slice(0, 30);
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  })();
  memoryCache.set(cacheKey, pending);
  try {
    const items = await pending;
    memoryCache.set(cacheKey, items);
    return items;
  } catch (error) {
    memoryCache.delete(cacheKey);
    throw error;
  }
}

export async function searchRadarPracticeQuestion(question, preferences = {}, options = {}) {
  const fetcher = typeof options.fetch === 'function' ? options.fetch : globalThis.fetch;
  if (typeof fetcher !== 'function') return null;
  const q = String(question || '').trim();
  if (q.length < 3 || q.length > 500) return null;
  const topic = topicFromQuestion(q);
  const candidates = QUESTION_PACK_DOCS.map(doc => ({ doc, score:scoreDocument(topic, doc, preferences) }))
    .filter(item => item.score >= 1.7)
    .sort((a,b) => b.score-a.score);
  const excluded = new Set(Array.isArray(options.excludeQuestionIds) ? options.excludeQuestionIds : []);

  for (const candidate of candidates) {
    try {
      const pack = await loadQuestionPack(candidate.doc, fetcher);
      if (!pack.length) continue;
      const qTokens = tokens(topic);
      const ranked = pack.map((item, index) => {
        const searchable = normalize([item.topic, item.subtopic, item.skill, item.prompt].join(' '));
        const score = qTokens.reduce((sum, token) => sum + (searchable.includes(token) ? 1 : 0), 0);
        return { item, index, score };
      }).filter(entry => !excluded.has(String(entry.item.id || '')))
        .sort((a,b) => b.score-a.score || a.index-b.index);
      const pool = ranked.length ? ranked : pack.map((item,index) => ({ item,index,score:0 }));
      const bestScore = pool[0]?.score || 0;
      const tied = pool.filter(entry => entry.score === bestScore);
      const choiceIndex = Number.isInteger(options.choiceIndex)
        ? Math.abs(options.choiceIndex) % tied.length
        : Math.floor(Math.random() * tied.length);
      const selected = tied[choiceIndex]?.item;
      if (!selected) continue;
      return {
        intent:'practice',
        title:candidate.doc.title + ' · questão de treino',
        summary:'Resolve a questão abaixo antes de abrir a explicação. Depois, compara teu raciocínio com a resolução comentada.',
        example:'',
        detail:'',
        quiz:{
          id:String(selected.id || '').slice(0, 100),
          prompt:String(selected.prompt).slice(0, 1400),
          options:selected.options.slice(0, 5).map(option => String(option).slice(0, 300)),
          answer:selected.answer,
          explanation:String(selected.explanation).slice(0, 1400),
          difficulty:String(selected.difficulty || 'não informada').slice(0, 32),
          skill:String(selected.skill || selected.subtopic || '').slice(0, 180),
          commonError:String(selected.commonError || '').slice(0, 400),
          whyWrong:String(selected.whyWrong || '').slice(0, 600),
          reviewHint:String(selected.reviewHint || '').slice(0, 400),
          selectedIndex:null,
          revealed:false,
        },
        source:'Radar EEAR · questão autoral/similar · não oficial',
        sourceUrl:QUESTIONS_GITHUB_ROOT + candidate.doc.path.replace(/\.md$/, '.json'),
        topicIds:[candidate.doc.id],
        relatedTopics:(candidate.doc.related || []).slice(0, 4),
      };
    } catch (_) {}
  }
  return null;
}

async function findLibraryMaterial(question, doc, fetcher) {
  const markdown = await loadRawDocument(doc, fetcher);
  const qTokens = tokens(question);
  let best = null;
  for (const row of extractTableRows(markdown)) {
    const clean = cleanMarkdown(row);
    const normalized = normalize(clean);
    const score = qTokens.reduce((sum, token) => sum + (normalized.includes(token) ? 1 : 0), 0);
    if (score && (!best || score > best.score)) best = { row, clean, score };
  }
  if (!best || best.score < 1) return null;
  const cells = best.row.split('|').map(cell => cell.trim());
  const linked = findLinkedUrl(best.row);
  const isProtected = /protegido/i.test(best.clean);
  const licenseNote = isProtected
    ? 'O catálogo classifica esta obra como protegida. O Soso não copia nem redistribui o texto; apresenta apenas a referência bibliográfica.'
    : 'O Radar EEAR indica domínio público para a obra original; a tradução, a edição e a digitalização específicas ainda precisam ser conferidas.';
  const title = cells[2] ? cleanMarkdown(cells[2]) : doc.title;
  return {
    intent: 'research', title: 'Biblioteca · ' + title,
    summary: best.clean.slice(0, 1250) + '. ' + licenseNote,
    example: '',
    detail: 'A disponibilidade de uma cópia online não equivale, por si só, a uma licença de redistribuição.',
    diagram: { type: 'outline', title: 'Ficha bibliográfica', nodes: [
      { label: 'Obra', detail: title },
      { label: 'Direitos', detail: isProtected ? 'Protegida — não reproduzir' : 'Domínio público indicado; conferir edição/tradução' },
      { label: 'Próximo passo', detail: linked ? 'Abrir a fonte e conferir o registro da edição.' : 'Consultar uma biblioteca ou catálogo autorizado.' },
    ]},
    source: 'Radar EEAR · catálogo bibliográfico e nota de direitos',
    sourceUrl: linked && !isProtected ? linked : GITHUB_ROOT + doc.path,
    topicIds: [doc.id], relatedTopics: doc.related || [],
  };
}
function isBibleQuestion(question) {
  const terms = new Set(tokens(question));
  const bibleTerms = [
    'biblia','testamento','tanakh','torah','evangelho','profeta','profecia','salmo',
    'genesis','exodo','levitico','deuteronomio','josue','juizes','samuel','cronicas',
    'salmos','proverbios','eclesiastes','isaias','jeremias','ezequiel','daniel',
    'mateus','marcos','lucas','joao','atos','romanos','corintios','galatas','efesios',
    'apocalipse','enoque','jubileus','tobias','judite','siracida','baruc','macabeus',
    'versiculo','capitulo',
  ];
  return bibleTerms.some(term => terms.has(term));
}
function isLibraryQuestion(question) {
  return /\b(livro|romance|autor|biblioteca|obra|dom casmurro|memorias postumas|machado de assis|tolstoi|dostoievski|camus|foucault|paulo freire|milton santos|hannah arendt|santo agostinho|confissoes|aristoteles|platao|nietzsche|descartes|newton|darwin|pascal|locke)\b/i.test(String(question || ''));
}
async function fetchMediaWikiResource(fetcher, url) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timeout = controller ? setTimeout(() => controller.abort(), 9000) : null;
  try {
    return await fetcher(url, {
      mode:'cors', credentials:'omit', cache:'force-cache', signal:controller?.signal,
    });
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

async function searchMediaWiki(apiRoot, query, fetcher) {
  const searchUrl = new URL(apiRoot);
  searchUrl.search = new URLSearchParams({
    action:'query', list:'search', srsearch:topicFromQuestion(query).slice(0, MAX_QUERY),
    srlimit:'4', format:'json', origin:'*',
  }).toString();
  const first = await fetchMediaWikiResource(fetcher, searchUrl.toString());
  if (!first?.ok) return [];
  const data = await first.json();
  const hits = Array.isArray(data?.query?.search) ? data.query.search.slice(0, 3) : [];
  if (!hits.length) return [];
  const pageUrl = new URL(apiRoot);
  pageUrl.search = new URLSearchParams({
    action:'query', prop:'extracts|info|contributors', exintro:'1', explaintext:'1',
    exchars:'1500', inprop:'url', pclimit:'5', titles:hits.map(hit => hit.title).join('|'),
    format:'json', origin:'*',
  }).toString();
  const second = await fetchMediaWikiResource(fetcher, pageUrl.toString());
  if (!second?.ok) return [];
  const details = await second.json();
  return Object.values(details?.query?.pages || {}).filter(page => page?.extract)
    .map(page => ({
      title:String(page.title || ''),
      extract:String(page.extract || '').slice(0, 1500),
      url:String(page.fullurl || ''),
      authors:Array.isArray(page.contributors) ? page.contributors.slice(0, 5).map(person => String(person?.name || '')).filter(Boolean).join(', ') : '',
    }));
}
async function searchOpenKnowledge(question, fetcher) {
  if (topicFromQuestion(question).length < 3) return null;
  const targets = [
    { api:'https://pt.wikibooks.org/w/api.php', name:'Wikilivros', license:'licença indicada na página' },
    { api:'https://pt.wikipedia.org/w/api.php', name:'Wikipédia', license:'CC BY-SA 4.0, salvo exceções indicadas' },
  ];
  for (const target of targets) {
    try {
      const pages = await searchMediaWiki(target.api, question, fetcher);
      const page = pages.find(item => item.extract.length > 100);
      if (!page) continue;
      return {
        intent:'research', title:target.name + ' · ' + page.title, summary:page.extract,
        example:'',
        detail:'Trecho introdutório recuperado sob demanda. Confere a página original para contexto, referências e licença aplicável.',
        diagram:{ type:'outline', title:'Leitura orientada', nodes:[
          { label:'Tema', detail:page.title },
          { label:'Ideia apresentada', detail:page.extract.slice(0, 300) },
          { label:'Verificação', detail:'Consulta as referências e a versão completa na fonte original.' },
        ]},
        source:target.name + ' · contribuições: ' + (page.authors || 'ver histórico da página') + ' · ' + target.license,
        sourceUrl:page.url,
        topicIds:['open:' + normalize(page.title).replace(/\s+/g,'-').slice(0,48)],
        relatedTopics:[],
      };
    } catch (_) {}
  }
  return makeSourceTrailMaterial(question);
}
export async function searchRadarKnowledge(question, preferences = {}, options = {}) {
  const fetcher = typeof options.fetch === 'function' ? options.fetch : globalThis.fetch;
  if (typeof fetcher !== 'function') return null;
  const q = String(question || '').trim();
  if (q.length < 3 || q.length > 500) return null;

  if (isLibraryQuestion(q) && !isBibleQuestion(q)) {
    const bookDoc = DOCS.find(doc => doc.id === 'radar:library:rights');
    try {
      const material = await findLibraryMaterial(q, bookDoc, fetcher);
      if (material) return material;
    } catch (_) {}
  }

  if (isBibleQuestion(q)) {
    const bibleDoc = DOCS.find(doc => doc.id === 'radar:bible:index');
    try {
      const markdown = await loadRawDocument(bibleDoc, fetcher);
      const qTokens = tokens(q);
      const row = extractTableRows(markdown).map(line => ({ line, score:qTokens.reduce((sum, token) => sum + (normalize(cleanMarkdown(line)).includes(token) ? 1 : 0), 0) }))
        .filter(item => item.score > 0).sort((a,b) => b.score-a.score)[0]?.line;
      if (row) {
        const bookTitle = cleanMarkdown(row.split('|')[2] || 'Livro bíblico');
        const sourceUrl = findLinkedUrl(row);
        return {
          intent:'research', title:'Bíblia · ' + bookTitle,
          summary:cleanMarkdown(row).slice(0, 1250) + '. O índice identifica a edição, os direitos a verificar e a tradição indicada para o contexto.',
          example:'',
          detail:'O índice do Radar EEAR não redistribui traduções modernas nem comentários protegidos. A edição histórica consultável e sua transcrição precisam ser avaliadas separadamente.',
          diagram:{ type:'outline', title:'Como consultar este livro', nodes:[
            { label:'Livro', detail:bookTitle },
            { label:'Texto', detail:'Confere a edição e o link indicados no índice.' },
            { label:'Contexto', detail:'Distingue análise histórica de interpretação confessional.' },
          ]},
          source:'Radar EEAR · índice de Bíblia e contexto',
          sourceUrl:sourceUrl || GITHUB_ROOT + bibleDoc.path,
          topicIds:[bibleDoc.id], relatedTopics:bibleDoc.related,
        };
      }
    } catch (_) {}
  }

  const candidates = DOCS.map(doc => ({ doc, score:scoreDocument(q, doc, preferences) }))
    .filter(item => item.score >= 1.7 && item.doc.id !== 'radar:bible:index')
    .sort((a,b) => b.score-a.score)
    .slice(0, 1);
  for (const candidate of candidates) {
    try {
      const markdown = await loadRawDocument(candidate.doc, fetcher);
      const material = materialFromDocument(q, candidate.doc, markdown);
      if (material) return material;
    } catch (_) {}
  }
  return searchOpenKnowledge(q, fetcher);
}
export function getRadarKnowledgeStats() {
  return {
    documents:DOCS.length,
    questionPacks:QUESTION_PACK_DOCS.length,
    authorialQuestions:QUESTION_PACK_DOCS.length * 15,
    physics:DOCS.filter(doc => doc.id.startsWith('radar:physics:')).length,
    mathematics:DOCS.filter(doc => doc.id.startsWith('radar:math:')).length,
    portuguese:DOCS.filter(doc => doc.id.startsWith('radar:portuguese:')).length,
    english:DOCS.filter(doc => doc.id.startsWith('radar:english:')).length,
    bibleAndBooks:DOCS.filter(doc => doc.id.includes(':bible:') || doc.id.includes(':library:')).length,
    mode:'retrieval-with-feedback',
  };
}
export function clearRadarKnowledgeCache() { memoryCache.clear(); }
