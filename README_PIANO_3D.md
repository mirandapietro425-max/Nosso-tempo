# Piano das Estrelas 3D

Minijogo solo do **Nosso Arcade**, aberto pelo cartão “Piano das Estrelas 3D” em `piano-3d.html`. Os demais jogos, incluindo Tiles Piano, continuam disponíveis.

## Recursos

- Piano renderizado em WebGL nativo, sem Three.js ou dependência essencial de CDN.
- Cena 3D ampliada e teclado tátil separado com teclas grandes, suporte a multitoque e troca de oitava.
- Controles por toque, mouse e teclado físico (`A W S E D F T G Y H U J K`; `Z`/`X` muda a oitava).
- Áudio sintetizado localmente com Web Audio API, ativado depois da primeira interação.
- Modos Livre, Aprender, Ouvir, Desafios e Ritmo. Quatro desafios progressivos foram cocriados com apoio do GPT-6 Luna e o progresso fica salvo localmente no navegador.
- Modo Ritmo com rodada de 16 notas, janela de precisão, pontuação, combo, feedback visual e recorde salvo localmente.
- O modo Aprender e os desafios exibem objetivo, nota atual e progresso; a tecla-alvo pode indicar o dedo sugerido. Estados distintos comunicam tecla pressionada, sustentada, alvo, acerto e erro.
- Efeitos de partículas limitados e respeito a `prefers-reduced-motion`, incluindo alvos sem animação quando a pessoa prefere movimento reduzido.
- Três melodias originais e trechos iniciais de “Für Elise” e “Ode à Alegria”, obras de Beethoven em domínio público, para escutar e praticar.
- Player oficial do YouTube carregado sob demanda, com “You Stole The Show” da Sienna Spiro e acesso a “MAYBE.” e “Die On This Hill”, além de Hello, Easy On Me, Rolling in the Deep e Someone Like You, da Adele. Os vídeos só são incorporados após clique explícito; o link oficial permanece disponível como alternativa.
- Os IDs da Adele são testados individualmente quanto a título e canal por `tests/check-youtube-embeds.mjs`. A checagem não altera `data-verified="false"`; a aprovação final continua manual.
- Metrônomo local com BPM ajustável de 40 a 200 e velocidade de reprodução entre 50% e 150% para melodias e MIDI.
- Afinador opcional: só pede microfone após toque explícito, estima a nota localmente e encerra as faixas ao desligar; nenhum áudio é gravado, enviado ou armazenado.
- Importação local de arquivos `.mid`/`.midi`, gravação e exportação MIDI; arquivos importados não são enviados.
- Arte PNG transparente dos dois gatinhos em `assets/piano-kittens.png`.
- O Service Worker usa cache `v123` e inclui no pré-cache a página `/piano-3d.html`, a arte `/assets/piano-kittens.png` e o CSS tátil. Depois da instalação do Service Worker, o minijogo e a arte podem abrir sem conexão; outros recursos privados continuam fora do pré-cache.

## Uso e compatibilidade

Abra o Nosso Tempo, entre em **Nosso Arcade** e selecione o cartão do Piano. Em um celular, toque nas teclas grandes abaixo da cena; mantenha uma tecla pressionada ou use vários dedos para acordes. Em **Aprender**, selecione uma melodia e toque as notas indicadas. Em **Desafios**, escolha um exercício, toque **Começar desafio** e siga as teclas douradas.

O navegador precisa oferecer WebGL e Web Audio. O som começa somente depois de uma interação, conforme a política de autoplay do navegador. Para validar localmente, sirva a pasta do projeto por HTTP e abra `/index.html`; a página usa caminhos relativos e pode ser aberta diretamente em `/piano-3d.html`.

As gravações de estudo são sintetizadas no próprio navegador. O player usa somente incorporação oficial do YouTube e só carrega depois de uma ação da pessoa; a reprodução depende de conexão à internet. O afinador usa Web Audio localmente e funciona apenas enquanto o botão estiver ligado. O `vercel.json` atual não define Content-Security-Policy; portanto, não há hoje uma diretiva `frame-src` que bloqueie o player. Se CSP for adicionada no futuro, permita pelo menos `https://www.youtube-nocookie.com` em `frame-src`.

## Testes

- `node tests/piano3d-smoke.mjs`: execução obrigatória no repositório completo. Verifica o catálogo, o Service Worker `v123`, o pré-cache offline dos recursos do piano, as rotas de fallback, o HTML, a arte original e sua dimensão.
- `node tests/piano3d-smoke.mjs --partial`: somente para um pacote deliberadamente incompleto. O modo informa explicitamente os arquivos ausentes; não substitui o teste completo do repositório.
- `node tests/check-youtube-embeds.mjs`: consulta o oEmbed oficial do YouTube e compara o título e canal esperados de cada faixa. Requer internet e não marca automaticamente os vídeos como aprovados.
