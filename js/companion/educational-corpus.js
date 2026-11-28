/*
 * Corpus educacional autoral e versionado do Soso.
 * As fontes indicam trilhas para conferência; o texto não copia páginas externas.
 */
const SOURCE_KHAN_MATH = {
  id: 'khan:matematica',
  name: 'Khan Academy · Matemática',
  url: 'https://pt.khanacademy.org/math',
  license: 'Conteúdo externo: não redistribuir; usar apenas como trilha e conferir os termos da fonte.',
};

export const CURATED_CORPUS = Object.freeze([
  {
    id: 'math:fracoes:introducao', version: 1, subject: 'matemática', level: 'fundamental',
    prerequisites: ['números naturais', 'divisão em partes iguais'],
    objectives: ['interpretar numerador e denominador', 'relacionar fração e parte de um todo'],
    title: 'Frações: parte de um todo',
    explanation: 'Uma fração representa uma ou mais partes iguais de um inteiro. O denominador informa em quantas partes iguais o inteiro foi dividido; o numerador informa quantas dessas partes foram consideradas.',
    example: 'Se uma pizza foi dividida em 8 fatias iguais e você comeu 3, a parte comida pode ser representada por 3/8.',
    commonError: 'Confundir o numerador com o denominador ou contar partes que não têm o mesmo tamanho.',
    verification: 'Em 5/6, o que o 6 informa e o que o 5 informa?',
    source: SOURCE_KHAN_MATH,
    related: ['frações equivalentes', 'números decimais', 'porcentagem'],
  },
  {
    id: 'math:probabilidade:basico', version: 1, subject: 'matemática', level: 'fundamental',
    prerequisites: ['contagem', 'frações'],
    objectives: ['identificar resultados possíveis', 'calcular probabilidade em casos equiprováveis'],
    title: 'Probabilidade em casos equiprováveis',
    explanation: 'Quando todos os resultados têm a mesma chance, a probabilidade de um evento é a quantidade de resultados favoráveis dividida pela quantidade total de resultados possíveis.',
    example: 'Em um dado comum, há 6 resultados possíveis. A chance de sair um número par é 3/6, porque os resultados favoráveis são 2, 4 e 6.',
    commonError: 'Usar como total apenas os resultados favoráveis ou esquecer que o modelo depende de resultados equiprováveis.',
    verification: 'Ao lançar um dado comum, qual é a probabilidade de sair um número maior que 4?',
    source: SOURCE_KHAN_MATH,
    related: ['frações', 'estatística', 'combinatória'],
  },
  {
    id: 'math:geometria:area', version: 1, subject: 'matemática', level: 'fundamental',
    prerequisites: ['multiplicação', 'unidades de medida'],
    objectives: ['distinguir área de perímetro', 'calcular a área de um retângulo'],
    title: 'Área e perímetro de um retângulo',
    explanation: 'Área mede a superfície interna de uma figura. Perímetro mede o comprimento do contorno. Em um retângulo, a área é comprimento vezes largura, enquanto o perímetro é a soma dos quatro lados.',
    example: 'Um retângulo de 5 m por 3 m tem área de 15 m² e perímetro de 16 m.',
    commonError: 'Usar unidade linear para área ou somar comprimento e largura como se isso fosse a área.',
    verification: 'Qual é a diferença entre a unidade m e a unidade m² nesse contexto?',
    source: SOURCE_KHAN_MATH,
    related: ['geometria', 'medidas', 'equações'],
  },
  {
    id: 'math:algebra:equacao', version: 1, subject: 'matemática', level: 'fundamental',
    prerequisites: ['operações básicas', 'igualdade'],
    objectives: ['preservar a igualdade', 'encontrar uma incógnita em equação simples'],
    title: 'Equação como equilíbrio',
    explanation: 'Uma equação afirma que duas expressões têm o mesmo valor. Para manter a igualdade verdadeira, uma operação feita em um lado também precisa ser feita no outro lado.',
    example: 'Em x + 4 = 10, subtraímos 4 dos dois lados e encontramos x = 6.',
    commonError: 'Mover um termo para o outro lado trocando o sinal sem entender qual operação foi aplicada nos dois lados.',
    verification: 'Qual operação deve ser feita nos dois lados de x + 7 = 12 para descobrir x?',
    source: SOURCE_KHAN_MATH,
    related: ['operações inversas', 'funções', 'sistemas lineares'],
  },
  {
    id: 'study:fontes:pesquisa', version: 1, subject: 'estudo', level: 'todos',
    prerequisites: ['leitura básica'],
    objectives: ['distinguir trilha de estudo de evidência', 'conferir a fonte original'],
    title: 'Como usar uma fonte de estudo',
    explanation: 'Uma trilha educacional indica onde aprofundar um assunto, mas o link não transforma automaticamente toda afirmação em fato. Para estudar com segurança, confira o trecho original, a data, o autor ou instituição e a licença indicada.',
    example: 'O Soso pode indicar uma página da Khan Academy para estudar probabilidade e separar essa indicação da explicação autoral que ele escreveu.',
    commonError: 'Confundir “encontrei um link” com “verifiquei cada afirmação do conteúdo”.',
    verification: 'Que informações você deve conferir antes de reutilizar um material encontrado na internet?',
    source: {
      id: 'sed-sc:ensino-medio',
      name: 'Secretaria de Estado da Educação de Santa Catarina · Recursos Digitais de Aprendizagem',
      url: 'https://www.sed.sc.gov.br/programas-e-projetos/recursos-digitais-de-aprendizagem-ensino-medio/',
      license: 'Catálogo de links; cada material externo tem seus próprios termos.',
    },
    related: ['proveniência', 'licenças', 'pensamento crítico'],
  },
]);

const REQUIRED = ['id', 'version', 'subject', 'level', 'prerequisites', 'objectives', 'title', 'explanation', 'example', 'commonError', 'verification', 'source', 'related'];
const LEVELS = new Set(['fundamental', 'médio', 'superior', 'todos']);

function text(value) { return typeof value === 'string' ? value.trim() : ''; }
function nonEmptyArray(value) { return Array.isArray(value) && value.length > 0 && value.every(item => text(item)); }

export function validateCorpusEntry(entry) {
  const errors = [];
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return ['entrada não é um objeto'];
  for (const field of REQUIRED) if (!(field in entry)) errors.push(`campo ausente: ${field}`);
  if (!text(entry.id)) errors.push('id vazio');
  if (!Number.isInteger(entry.version) || entry.version < 1) errors.push('version deve ser inteiro positivo');
  if (!text(entry.subject)) errors.push('subject vazio');
  if (!LEVELS.has(text(entry.level))) errors.push('level inválido');
  for (const field of ['prerequisites', 'objectives', 'related']) if (!nonEmptyArray(entry[field])) errors.push(`${field} deve ser uma lista de textos`);
  for (const field of ['title', 'explanation', 'example', 'commonError', 'verification']) if (!text(entry[field])) errors.push(`${field} vazio`);
  if (!entry.source || typeof entry.source !== 'object' || !text(entry.source.id) || !text(entry.source.name) || !/^https:\/\//.test(text(entry.source.url)) || !text(entry.source.license)) errors.push('source precisa de id, name, URL HTTPS e license');
  return errors;
}

export function validateCorpus(entries) {
  if (!Array.isArray(entries)) return { valid: false, errors: ['corpus não é uma lista'], entries: 0 };
  const errors = entries.flatMap((entry, index) => validateCorpusEntry(entry).map(error => `#${index + 1}: ${error}`));
  const ids = new Set();
  for (const entry of entries) {
    if (ids.has(entry?.id)) errors.push(`id duplicado: ${entry.id}`);
    if (entry?.id) ids.add(entry.id);
  }
  return { valid: errors.length === 0, errors, entries: entries.length };
}

export function searchCorpus(query, entries = CURATED_CORPUS, limit = 5) {
  const normalized = text(query).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (normalized.length < 2) return [];
  return entries.map(entry => {
    const haystack = [entry.title, entry.subject, entry.explanation, ...entry.related].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const terms = normalized.split(/\s+/).filter(term => term.length > 2);
    const score = terms.reduce((sum, term) => sum + (haystack.includes(term) ? 1 : 0), 0);
    return { entry, score };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id)).slice(0, Math.max(1, limit)).map(item => item.entry);
}
