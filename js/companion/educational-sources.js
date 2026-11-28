/*
 * Trilhas externas curadas para aprofundamento.
 * O catálogo guarda apenas metadados e links; não redistribui o conteúdo das fontes.
 */
const SOURCES = Object.freeze([
  {
    id: 'khan:brasil',
    name: 'Khan Academy Brasil',
    url: 'https://pt.khanacademy.org/brasil',
    subjects: ['matemática', 'ciências', 'português', 'computação', 'economia'],
    terms: ['matematica', 'matemática', 'algebra', 'geometria', 'probabilidade', 'ciencias', 'ciências', 'biologia', 'fisica', 'física', 'quimica', 'química', 'portugues', 'português', 'programacao', 'programação'],
    access: 'gratuito',
    provenance: 'Página oficial da Khan Academy Brasil; consultada em 2026-11-28.',
    note: 'Usa exercícios, vídeos e artigos da própria plataforma. O Soso abre a trilha, mas não copia o curso.'
  },
  {
    id: 'khan:matematica',
    name: 'Khan Academy · Matemática',
    url: 'https://pt.khanacademy.org/math',
    subjects: ['matemática', 'educação financeira', 'estatística'],
    terms: ['matematica', 'matemática', 'fracoes', 'frações', 'equacao', 'equação', 'funcoes', 'funções', 'trigonometria', 'estatistica', 'estatística', 'probabilidade', 'pre-calculo', 'pre cálculo'],
    access: 'gratuito',
    provenance: 'Página oficial de cursos de Matemática da Khan Academy; consultada em 2026-11-28.',
    note: 'A página organiza cursos por ano e tema, incluindo álgebra, geometria, estatística e pré-cálculo.'
  },
  {
    id: 'sed-sc:ensino-medio',
    name: 'Secretaria de Estado da Educação de Santa Catarina · Recursos Digitais de Aprendizagem',
    url: 'https://www.sed.sc.gov.br/programas-e-projetos/recursos-digitais-de-aprendizagem-ensino-medio/',
    subjects: ['ensino médio', 'língua portuguesa', 'redação', 'inglês', 'artes', 'matemática', 'ciências humanas', 'ciências da natureza'],
    terms: ['ensino medio', 'ensino médio', 'enem', 'redacao', 'redação', 'literatura', 'ingles', 'inglês', 'artes', 'geografia', 'historia', 'história', 'sociologia', 'filosofia'],
    access: 'gratuito na internet',
    provenance: 'Portal oficial da Secretaria de Estado da Educação de SC; consultado em 2026-11-28.',
    note: 'É um catálogo de plataformas e objetos de aprendizagem; cada recurso deve ser conferido na página original.'
  },
  {
    id: 'rea:bahia',
    name: 'Iniciativa Educação Aberta · Recursos Educacionais Abertos',
    url: 'https://ambiente.educacao.ba.gov.br/conteudos/7950',
    subjects: ['recursos educacionais abertos', 'ciências', 'matemática', 'humanas', 'linguagens'],
    terms: ['recurso educacional aberto', 'recursos educacionais abertos', 'rea', 'licenca', 'licença', 'conteudo aberto', 'conteúdo aberto'],
    access: 'catálogo público; licença deve ser conferida item a item',
    provenance: 'Página do ambiente educacional da Secretaria da Educação da Bahia; referência localizada em 2026-11-28.',
    note: 'A abertura do recurso não autoriza automaticamente copiar ou redistribuir qualquer material; a licença do item precisa ser verificada.'
  }
]);

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function listEducationalSources() {
  return SOURCES.map(source => ({ ...source, subjects: [...source.subjects], terms: [...source.terms] }));
}

export function findEducationalSources(query, limit = 3) {
  const text = normalize(query);
  if (text.length < 3) return [];
  const matches = SOURCES.map(source => {
    const score = source.terms.reduce((total, term) => {
      const normalized = normalize(term);
      return total + (normalized && (` ${text} `).includes(` ${normalized} `) ? 1 : 0);
    }, 0);
    return { source, score };
  }).filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score || a.source.id.localeCompare(b.source.id));
  return matches.slice(0, Math.max(1, Math.min(5, Number(limit) || 3))).map(item => ({ ...item.source, matchScore: item.score }));
}

export function makeSourceTrailMaterial(query) {
  const sources = findEducationalSources(query, 3);
  if (!sources.length) return null;
  const topic = String(query || '').trim().slice(0, 120);
  return {
    intent: 'research',
    title: `Trilhas externas para estudar: ${topic}`,
    summary: `Não encontrei uma explicação local suficiente sobre “${topic}”. Separei trilhas públicas para você aprofundar o tema e conferir o conteúdo diretamente na fonte.`,
    example: '',
    detail: sources.map((source, index) => `${index + 1}. ${source.name}: ${source.note} ${source.provenance}`).join('\n\n'),
    diagram: { type: 'outline', title: 'Como usar as trilhas', nodes: [
      { label: 'Tema', detail: topic },
      { label: 'Escolha uma trilha', detail: sources.map(source => source.name).join(' · ') },
      { label: 'Confira a fonte', detail: 'Leia o material original e observe a licença indicada na própria página.' },
    ]},
    source: sources.map(source => source.name).join(' · '),
    sourceUrl: sources[0].url,
    topicIds: sources.map(source => source.id),
    relatedTopics: sources.flatMap(source => source.subjects).slice(0, 6),
    externalSources: sources.map(source => ({ id: source.id, name: source.name, url: source.url, provenance: source.provenance })),
  };
}
