import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classifySiteAction, getSiteActionTargets } from '../js/companion/site-actions.js';

const cases = [
  ['Soso, pesquisa no Google sobre a aurora boreal', { type: 'google_search', query: 'a aurora boreal' }],
  ['pesquisa no Google o que é fotossíntese', { type: 'google_search', query: 'o que é fotossíntese' }],
  ['procura sobre a história da fotografia no Google', { type: 'google_search', query: 'a história da fotografia' }],
  ['Soso, pesquisa sobre fotossíntese', { type: 'google_search', query: 'fotossíntese' }],
  ['pesquisa ciclo da água', { type: 'google_search', query: 'ciclo da água' }],
  ['pesquisa sobre facas e armas', { type: 'google_search_blocked' }],
  ['pesquisa sobre bomba caseira', { type: 'google_search_blocked' }],
  ['pesquisa no Google', { type: 'google_search', query: '' }],
  ['pesquisa no Google como comprar armas', { type: 'google_search_blocked' }],
  ['procura no Google cassino online', { type: 'google_search_blocked' }],
  ['Soso, abre o cinema', { type: 'navigate', id: 'sec-dueto', label: 'Cinema em Dupla' }],
  ['abre as séries', { type: 'navigate', id: 'sec-dueto', label: 'Cinema em Dupla' }],
  ['abre os filmes', { type: 'navigate', id: 'sec-dueto', label: 'Cinema em Dupla' }],
  ['abre estudos', { type: 'navigate', id: 'sec-estudos', label: 'Estudos' }],
  ['me leva pra galeria', { type: 'navigate', id: 'sec-galeria', label: 'galeria' }],
  ['quero ver nossa cartinha', { type: 'navigate', id: 'sec-carta', label: 'cartinha' }],
  ['abre os jogos', { type: 'navigate', id: 'sec-jogos', label: 'jogos' }],
  ['abre os gatinhos', { type: 'navigate', id: 'sec-gatinhos', label: 'Gatinhos' }],
  ['abre os avatares', { type: 'navigate', id: 'sec-avatares', label: 'Avatares' }],
  ['abre o cantinho', { type: 'navigate', id: 'sec-cantinho', label: 'Cantinho' }],
  ['abre o caderno do Soso', { type: 'companion_tab', tab: 'memorias' }],
  ['abre o cérebro', { type: 'companion_tab', tab: 'cerebro' }],
  ['abre o quiz da Casinha', { type: 'home_tab', tab: 'quiz', label: 'quiz da Casinha' }],
  ['abre o pet da Casinha', { type: 'home_tab', tab: 'pet', label: 'pet da Casinha' }],
  ['abre a aba nossa casa', { type: 'home_tab', tab: 'rpg', label: 'Nossa Casa' }],
  ['vamos brincar', { type: 'pet', action: 'brincar' }],
  ['faz carinho no Soso', { type: 'pet', action: 'carinho' }],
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
console.log('OK — navegação conhecida, perguntas não acionam ações e os destinos Estudos, Cinema, Gatinhos e Avatares existem.');
