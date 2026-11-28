import assert from 'node:assert/strict';
import {
  searchRadarKnowledge,
  searchRadarPracticeQuestion,
  getRadarKnowledgeStats,
  clearRadarKnowledgeCache,
} from '../js/companion/radar-knowledge.js';

const stats = getRadarKnowledgeStats();
assert.equal(stats.physics, 7);
assert.equal(stats.mathematics, 7);
assert.equal(stats.portuguese, 7);
assert.equal(stats.english, 7);
assert.equal(stats.bibleAndBooks, 5);
assert.equal(stats.documents, 34);
assert.equal(stats.questionPacks, 28);
assert.equal(stats.authorialQuestions, 420);

clearRadarKnowledgeCache();
let requested = '';
const physics = await searchRadarKnowledge('Me explica cinemática', {}, {
  fetch: async url => {
    requested = String(url);
    return {
      ok: true,
      text: async () => [
        '# Física — Cinemática',
        '',
        '## Explicação curta',
        'Cinemática descreve a posição dos corpos e como ela muda ao longo do tempo. O movimento depende do referencial escolhido.',
        '',
        '## Exemplo resolvido',
        'Um carro percorre 100 metros em 5 segundos. A rapidez média é 20 metros por segundo.',
        '',
      ].join('\n'),
    };
  },
});
assert.match(requested, /fis-cinematica\.md$/);
assert.match(physics?.title || '', /Física — Cinemática/);
assert.match(physics?.summary || '', /referencial/);
assert.match(physics?.sourceUrl || '', /radar-eear\/blob\/main\/public\/content\/fisica\/fis-cinematica\.md$/);
assert.deepEqual(physics?.topicIds, ['radar:physics:kinematics']);
assert(physics?.relatedTopics?.includes('Física — Dinâmica'));

clearRadarKnowledgeCache();
const bibleIndex = [
  '# Bíblia — índice',
  '| Slug | Nome | Texto consultável | Direitos |',
  '|---|---|---|---|',
  '| isaiah | Isaías | [Almeida 1819](https://pt.wikisource.org/wiki/Joao_Ferreira_de_Almeida_1819) | Edição histórica; verificar transcrição |',
].join('\n');
const bible = await searchRadarKnowledge('Me explica o livro de Isaías', {}, {
  fetch: async () => ({ ok: true, text: async () => bibleIndex }),
});
assert.match(bible?.title || '', /Isaías/);
assert.match(bible?.sourceUrl || '', /^https:\/\/pt\.wikisource\.org\//);
assert.match(bible?.detail || '', /traduções modernas/);

clearRadarKnowledgeCache();
const rightsCatalog = [
  '| id | título | autor | status de direitos | capa reutilizável | fonte legal |',
  '|---|---|---|---|---|---|',
  '| machado-dom-casmurro | Dom Casmurro | Machado de Assis | domínio público | sim | [gutenberg](https://www.gutenberg.org/ebooks/55752) |',
  '| arendt-origens | As Origens do Totalitarismo | Hannah Arendt | protegido | não | nenhuma |',
].join('\n');
const publicBook = await searchRadarKnowledge('Me fala sobre Dom Casmurro', {}, {
  fetch: async () => ({ ok: true, text: async () => rightsCatalog }),
});
assert.match(publicBook?.title || '', /Dom Casmurro/);
assert.match(publicBook?.sourceUrl || '', /^https:\/\/www\.gutenberg\.org\//);

clearRadarKnowledgeCache();
const protectedBook = await searchRadarKnowledge('Me explica Hannah Arendt', {}, {
  fetch: async () => ({ ok: true, text: async () => rightsCatalog }),
});
assert.match(protectedBook?.title || '', /As Origens do Totalitarismo/);
assert.match(protectedBook?.summary || '', /protegida/i);
assert.match(protectedBook?.sourceUrl || '', /radar-eear\/blob\/main\/public\/content\/referencias\/livros_direitos\.md$/);
assert.doesNotMatch(protectedBook?.sourceUrl || '', /archive\.org|gutenberg\.org/);

clearRadarKnowledgeCache();
const wikipediaCalls = [];
const openMaterial = await searchRadarKnowledge('Me explica astrofotografia', {}, {
  fetch: async url => {
    const parsed = new URL(String(url));
    wikipediaCalls.push(parsed);
    if (parsed.hostname === 'pt.wikibooks.org') {
      return { ok: true, json: async () => ({ query: { search: [] } }) };
    }
    if (parsed.searchParams.get('list') === 'search') {
      return { ok: true, json: async () => ({ query: { search: [{ title: 'Astrofotografia' }] } }) };
    }
    return {
      ok: true,
      json: async () => ({
        query: {
          pages: {
            123: {
              title: 'Astrofotografia',
              extract: 'Astrofotografia é a prática de registrar imagens de objetos celestes usando câmeras e instrumentos ópticos. Este trecho simulado representa apenas o resumo introdutório da página e não substitui a leitura das referências.',
              contributors: [{ name: 'Colaborador A' }, { name: 'Colaborador B' }],
              fullurl: 'https://pt.wikipedia.org/wiki/Astrofotografia',
            },
          },
        },
      }),
    };
  },
});
assert.match(openMaterial?.title || '', /Wikipédia · Astrofotografia/);
assert.match(openMaterial?.sourceUrl || '', /^https:\/\/pt\.wikipedia\.org\//);
assert.match(openMaterial?.source || '', /Colaborador A/);
const mediaWikiCalls = wikipediaCalls.filter(url => ['pt.wikibooks.org', 'pt.wikipedia.org'].includes(url.hostname));
assert(mediaWikiCalls.length >= 2);
assert(mediaWikiCalls.every(url => url.searchParams.get('origin') === '*'));
assert(mediaWikiCalls.some(url => url.hostname === 'pt.wikipedia.org' && url.searchParams.get('list') === 'search'));


clearRadarKnowledgeCache();
const questionPack = [
  {
    id: 'm45-fis-cinematica-01',
    topic: 'Cinemática',
    subtopic: 'referencial e repouso',
    prompt: 'Um elevador sobe verticalmente a 2 m/s. Qual é a velocidade da pessoa em relação ao elevador e ao prédio?',
    options: ['0 m/s e +2 m/s', '+2 m/s e 0 m/s', '-2 m/s e +2 m/s', '0 m/s e -2 m/s'],
    answer: 0,
    explanation: 'A pessoa está em repouso no referencial do elevador e acompanha o elevador a +2 m/s em relação ao prédio.',
    difficulty: 'intermediária',
    origin: 'autoral/similar',
    contentId: 'fis-cinematica',
    skill: 'identificar a dependência do movimento em relação ao referencial',
    commonError: 'Supor que repouso ou movimento seja uma propriedade absoluta.',
    whyWrong: 'As demais alternativas trocam o referencial ou invertem o sentido positivo.',
    reviewHint: 'Complete a frase: velocidade em relação a quem?',
  },
  {
    id: 'm45-fis-cinematica-02',
    topic: 'Cinemática',
    subtopic: 'posição e deslocamento',
    prompt: 'Um móvel passa de x = -4 m para x = 11 m. Qual é o deslocamento?',
    options: ['-15 m', '-7 m', '+15 m', '+7 m'],
    answer: 2,
    explanation: 'O deslocamento é a posição final menos a inicial: 11 - (-4) = +15 m.',
    difficulty: 'intermediária',
    origin: 'autoral/similar',
    contentId: 'fis-cinematica',
    skill: 'calcular deslocamento com posições orientadas',
  },
  {
    id: 'not-authored',
    topic: 'Cinemática',
    prompt: 'Não deve entrar no treino.',
    options: ['A', 'B'],
    answer: 0,
    explanation: 'origem não identificada',
    origin: 'official-copy',
    contentId: 'fis-cinematica',
  },
];
const practice = await searchRadarPracticeQuestion('Me passa uma questão de cinemática', {}, {
  choiceIndex: 0,
  fetch: async url => {
    assert.ok(String(url).endsWith('/public/questions/fisica/fis-cinematica.json'));
    return { ok: true, text: async () => JSON.stringify(questionPack) };
  },
});
assert.equal(practice?.intent, 'practice');
assert.equal(practice?.quiz?.id, 'm45-fis-cinematica-01');
assert.equal(practice?.quiz?.answer, 0);
assert.equal(practice?.quiz?.options.length, 4);
assert.ok((practice?.sourceUrl || '').endsWith('/public/questions/fisica/fis-cinematica.json'));
assert.equal(practice?.source, 'Radar EEAR · questão autoral/similar · não oficial');

clearRadarKnowledgeCache();
const nextPractice = await searchRadarPracticeQuestion('Me passa uma questão de cinemática', {}, {
  excludeQuestionIds: ['m45-fis-cinematica-01'],
  choiceIndex: 0,
  fetch: async () => ({ ok: true, text: async () => JSON.stringify(questionPack) }),
});
assert.equal(nextPractice?.quiz?.id, 'm45-fis-cinematica-02');

console.log('OK — recuperação do Radar EEAR, questões, Bíblia, catálogo com direitos e fallback Wikimedia (fetch simulado).');
