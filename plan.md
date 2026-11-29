# Plano — Nosso Tempo

## Objetivo
Preservar as experiências do casal e a navegação atual, integrar a casa 3D enviada apenas na aba Nossa Casa, refinar o piano WebGL com foco em acessibilidade e atualizar o conhecimento local revisável da Soso.

## Implementação
- Tratar o Estúdio de Estudos como uma ficha multimídia local: explicação, exemplo, esquema comparativo/processual, questão, fontes e conexões; pesquisa de vídeo é manual e claramente identificada, sem afirmar curadoria quando não houver vídeo verificado.
- Manter o timer de foco e pausa personalizável no navegador, fora do snapshot remoto de memória, com transições explícitas e respeito a movimento reduzido.
- Aplicar efeitos determinísticos de foto no dispositivo antes do armazenamento local do Mural, oferecer captura de câmera somente após toque e preservar uma opção Natural; nenhum filtro envia a foto para IA.
- Evoluir a presença visual do Soso em fatias separadas: avatar/roupas persistidos localmente, emotes e gráficos educacionais determinísticos, sempre com alternativa acessível e `prefers-reduced-motion`.
- Tornar a entrada silenciosa: a carta de boas-vindas aparece somente uma vez por dispositivo e o recadinho diário deixa de abrir automaticamente; ambos continuam acessíveis por interação.
- Reduzir interrupções: mensagens românticas flutuantes deixam de surgir sozinhas e partículas decorativas ficam mais leves, especialmente no celular e com movimento reduzido.
- Simplificar a navegação inicial: manter cinco atalhos primários visíveis e agrupar os demais em “Explorar todas as áreas”.
- Melhorar responsividade: ajustar hero, grade de atalhos, espaçamento, alvos de toque e largura de conteúdo em telas pequenas e grandes.
- Preservar as seções e dados existentes; as mudanças serão apenas de apresentação e comportamento de entrada.
- Substituir somente o conteúdo de `#home-rpg-wrap` pelo iframe do jogo fornecido em `/games/nossa-casa-3d/index.html`; manter o contêiner externo, as abas Pet/Quiz e o Arcade intactos.
- Proteger o iframe de rerenderizações do `renderRPG()`, acrescentar o CSS isolado do embed e pré-cachear o novo HTML com uma versão nova do Service Worker.
- Manter o save novo na chave `nossotempo3d:v1`; não apagar nem migrar automaticamente dados antigos da casa.
- Refinar a apresentação do piano WebGL sem alterar mecânica, controles, áudio local, gravação/importação MIDI ou privacidade do afinador; reduzir brilho decorativo, clarificar contraste/estados e manter alvos táteis, foco visível e movimento reduzido, sem dependências ou pós-processamento.
- Acrescentar à Soso fatos revisados da casa integrada e do piano com ID, projeto, status, fonte e data; filtrar pelo projeto antes do ranking, pedir distinção para saves ambíguos e testar abstenção; feedback continua alterando associações, não fatos nem pesos de GPT.

## Continuação aprovada — primeiro bloco do painel da Soso
- Usar uma área `<textarea>` multilinha com redimensionamento limitado e regra de teclado independente: Enter envia, Shift+Enter mantém a quebra e composição IME não envia.
- Manter o botão de voz opcional e o envio textual; não focar automaticamente o campo em telas táteis.
- Dar ao painel semântica de diálogo não modal e nome acessível; mover o foco inicial mobile para o próprio diálogo, retornar ao launcher ao fechar e preservar navegação por teclado.
- Dar mais espaço à conversa e dimensionar o painel para `visualViewport`/safe areas; garantir alvos táteis confortáveis e saída animada dispensável por `prefers-reduced-motion`.
- Manter separadas as próximas fatias: estados e reações do avatar, avatares cuidáveis, gatinhos, Cinema em Dupla, animações reutilizáveis e fluxo de mídia compartilhada com seleção, prévia, confirmação e entrega verificável.
- Não superar a autenticação do aparelho. Para verificar a interface completa, usar uma sessão autorizada; fixtures sem dados privados servem apenas para inspecionar o HTML/CSS e não substituem a navegação real no site.

## Estrutura relevante
- `index.html`: composição da entrada, hero e navegação.
- `js/ui.js`: recadinho diário, contador e efeitos de UI.
- `js/app.js`: carta de boas-vindas e orquestração dos módulos.
- `js/experience.js`: partículas e mensagens românticas automáticas.
- `css/main.css`, `css/mobile.css`, `css/redesign.css`: layout e responsividade.
- `index.html`, `js/home.js`, `css/home.css`: painel da aba Nossa Casa e incorporação isolada do jogo.
- `games/nossa-casa-3d/index.html`, `sw.js`: jogo fornecido e funcionamento offline.
- `piano-3d.html`, `css/piano-3d-touch.css`: cena WebGL, acessibilidade e teclado tátil.
- `js/companion/project-knowledge.js` e `tests/`: conhecimento local da Soso e verificações smoke.
- `js/companion/companion.js`, `js/companion/chat-input.js` e `css/companion.css`: painel, interação, entrada de conversa e estilos da Soso.
