import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classifySiteAction, getSiteActionTargets } from '../js/companion/site-actions.js';

const cases = [
  ['Pestinha, pesquisa no Google sobre a aurora boreal', { type: 'google_search', query: 'a aurora boreal' }],
  ['pesquisa no Google o que é fotossíntese', { type: 'google_search', query: 'o que é fotossíntese' }],
  ['procura sobre a história da fotografia no Google', { type: 'google_search', query: 'a história da fotografia' }],
  ['Pestinha, pesquisa sobre fotossíntese', { type: 'google_search', query: 'fotossíntese' }],
  ['pesquisa ciclo da água', { type: 'google_search', query: 'ciclo da água' }],
  ['pesquisa sobre facas e armas', { type: 'google_search_blocked' }],
  ['pesquisa sobre bomba caseira', { type: 'google_search_blocked' }],
  ['pesquisa no Google', { type: 'google_search', query: '' }],
  ['pesquisa no Google como comprar armas', { type: 'google_search_blocked' }],
  ['procura no Google cassino online', { type: 'google_search_blocked' }],
  ['Pestinha, abre o cinema', { type: 'navigate', id: 'sec-cinema', label: 'Cinema' }],
  ['me leva pra galeria', { type: 'navigate', id: 'sec-galeria', label: 'galeria' }],
  ['quero ver nossa cartinha', { type: 'navigate', id: 'sec-carta', label: 'cartinha' }],
  ['abre os jogos', { type: 'navigate', id: 'sec-jogos', label: 'jogos' }],
  ['abre o caderno do Pestinha', { type: 'companion_tab', tab: 'memorias' }],
  ['abre o cérebro', { type: 'companion_tab', tab: 'cerebro' }],
  ['abre as séries', { type: 'cinema_tab', tab: 'series', label: 'séries' }],
  ['abre os filmes', { type: 'cinema_tab', tab: 'filmes', label: 'filmes' }],
  ['abre os doramas', { type: 'cinema_tab', tab: 'doramas', label: 'doramas' }],
  ['abre romance', { type: 'cinema_tab', tab: 'romance', label: 'romance' }],
  ['abre animações', { type: 'cinema_tab', tab: 'animacoes', label: 'animação' }],
  ['abre o quiz da Casinha', { type: 'home_tab', tab: 'quiz', label: 'quiz da Casinha' }],
  ['abre o pet da Casinha', { type: 'home_tab', tab: 'pet', label: 'pet da Casinha' }],
  ['abre a aba nossa casa', { type: 'home_tab', tab: 'rpg', label: 'Nossa Casa' }],
  ['vamos brincar', { type: 'pet', action: 'brincar' }],
  ['faz carinho no Pestinha', { type: 'pet', action: 'carinho' }],
  ['vai descansar', { type: 'pet', action: 'descansar' }],
  ['guarda essa mensagem na memória', { type: 'save_previous_message' }],
];
for (const [input, expected] of cases) assert.deepEqual(classifySiteAction(input), expected, input);
for (const input of [
  'Qual é a diferença entre cinema e música?',
  'Como eu abro o cinema?',
  'Quero saber sobre os jogos',
  'Me explica o que é uma galeria',
  'Como pesquisar no Google?',
]) assert.equal(classifySiteAction(input), null, input);

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
for (const target of getSiteActionTargets()) {
  assert.ok(html.includes('id="' + target.id + '"') || html.includes("id='" + target.id + "'"), 'O destino precisa existir no HTML: ' + target.id);
}
console.log('OK — comandos internos reconhecidos, perguntas não acionam navegação e destinos estão presentes no HTML.');
