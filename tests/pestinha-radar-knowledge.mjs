import assert from 'node:assert/strict';
import {
  searchRadarKnowledge,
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
const bible = await searchRadarKnowledge('Me explica Isaías', {}, {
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
assert(wikipediaCalls.every(url => url.searchParams.get('origin') === '*'));
assert(wikipediaCalls.some(url => url.searchParams.get('list') === 'search'));

console.log('OK — recuperação do Radar EEAR, Bíblia, catálogo com direitos e fallback Wikimedia (fetch simulado).');
