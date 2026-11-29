# TODO — Nosso Tempo

## Entrada sem excesso visual
- [x] Ao abrir o site, não exibir popup diário automaticamente depois da carta de boas-vindas.
- [x] Exibir a carta de boas-vindas no máximo uma vez por dispositivo e manter o fechamento por toque.
- [x] Não iniciar música ou mensagem romântica sem uma ação explícita da pessoa.

## Casa 3D, piano e Soso — etapa atual
- [x] Colocar a casa 3D enviada no lugar do conteúdo antigo da aba “Nossa Casa”, dentro do painel existente, preservando a estrutura externa, as abas Pet e Quiz, o Arcade e os dados antigos; manter o save do jogo novo separado na chave `nossotempo3d:v1`. Smoke test confirma iframe, rerender, abas e chave própria.
- [x] Perguntar ao Agent do Replit como deixar mais bonito o piano WebGL e aplicar refinamentos visuais de baixo risco sem remover seus controles, modos, áudio ou recursos existentes; preservar foco visível, movimento reduzido e a análise local do afinador. Aplicados contraste/estados CSS, alvos táteis e brilho estelar reduzido sem pós-processamento.
- [x] Consultar Claude e GPT pelo My Browser sobre melhorias revisáveis do Soso e do site, sem misturar o projeto NeonPlay com Nosso-tempo. Consultas consultivas feitas em chats separados; o Replit também foi consultado no chat próprio do piano.
- [x] Melhorar o Soso com conhecimento local curado e testado, sem afirmar treinamento permanente dos pesos de um modelo GPT; feedback continua sendo mecanismo separado. Novos fatos têm projeto, status, fonte e data; testes cobrem separação, abstenção e feedback.
- [x] Se o Replit solicitar uma arte específica para a melhoria, criar essa arte e integrá-la somente ao Nosso-tempo. O Replit não solicitou arte nesta rodada.
- [x] Usar o GitHub conectado para concluir o código; confirmar o novo deploy Vercel antes de dizer que a produção foi atualizada. Evidência: `7d37a3f` em `origin/main`; deployment `dpl_J51x8Hm7iP3vCKoZFKTt8CnsKapE` ficou `READY` em produção no SHA `7d37a3fc2ece7a880473acd164c28052cf12cf27`. O alias público [nosso-tempo-one.vercel.app](https://nosso-tempo-one.vercel.app) passou por HTTP 200 em `/`, `/games/nossa-casa-3d/`, `/piano-3d.html` e `/sw.js`; marcadores da integração da casa e do cache `v95` foram conferidos.

## Navegação clara
- [x] Manter apenas os atalhos mais importantes visíveis no primeiro viewport.
- [x] Disponibilizar as demais áreas em um agrupador acessível e responsivo.

## Responsividade e acabamento
- [x] Melhorar leitura, espaçamento e alvos de toque em celular.
- [x] Preservar uma composição equilibrada em desktop e respeitar movimento reduzido.
- [x] Rodar os testes existentes e verificar o build/servidor estático antes do commit.

## Estúdio de Estudos e mídia segura
- [x] Organizar respostas de estudo em fichas com explicação, exemplo, esquema, questão, fonte, conexões e comparação entre conceitos.
- [x] Oferecer pesquisa manual de vídeo no YouTube a partir do tema do cartão, avisando que o resultado precisa ser conferido; não reproduzir nem convidar automaticamente.
- [x] Manter o timer de foco/pausa personalizável localmente e excluir `studyTimer` do payload remoto de memória.
- [ ] Curar vídeos educacionais específicos com URL, autor, licença e legenda antes de apresentá-los como recomendação do Soso.

## Fotos, ligação e presença visual do Soso
- [x] Permitir captura de foto após ação explícita e aplicar efeitos locais Natural, Dourado, Vintage, Preto e branco ou Suave antes de salvar no Mural.
- [ ] Integrar uma camada visual de efeitos ao fluxo real de ligação quando existir câmera compartilhada; atualmente o Cinema em Dupla é vídeo sincronizado, não uma videochamada.
- [ ] Criar catálogo de roupas/avatar persistido localmente e selecionável durante a conversa.
- [ ] Criar gráficos educacionais determinísticos e emotes/elementos animados com alternativa para movimento reduzido.

## Soso — painel conversável e responsivo (primeiro bloco, 2026-11-29)
- [x] Trocar o campo de uma linha por uma área multilinha expansível, manter o botão Enviar, enviar com Enter, quebrar linha com Shift+Enter e não enviar enquanto houver composição de texto IME, inclusive com o fallback legado `keyCode === 229`.
- [x] Dar ao diálogo um nome acessível; ao abrir no celular, focar o próprio diálogo (sem abrir teclado virtual); ao fechar, devolver primeiro o foco ao launcher, tornar o painel `inert` e então atualizar `aria-hidden`; manter entrada textual independente do suporte de voz.
- [x] Ampliar o espaço de conversa, usar a viewport visual e safe areas em telas estreitas, oferecer alvos táteis de pelo menos 44 px em todas as larguras (inclusive nas abas fora do breakpoint mobile) e respeitar `prefers-reduced-motion` no fechamento.
- [x] Isolar a regra de teclado em `js/companion/chat-input.js` e as métricas de viewport em `js/companion/panel-viewport.js`; manter o cancelamento/guarda do fechamento; adicionar seis subtestes determinísticos em `tests/companion-chat-input.test.mjs`; atualizar contratos de cache `v112` e o smoke de segurança para tolerar quebra de linha na formatação.
- [x] Executar `node --test tests/companion-chat-input.test.mjs` (6/6); executar `node --test tests/*.mjs tests/*.test.mjs` (66/66 testes passaram); `node --check` nos módulos JS tocados e `git diff --check` passaram.
- [x] Inspecionar visualmente fixture isolado derivado do HTML real do painel e do `css/companion.css` em Chromium 1280×900 e 390×844. Não carrega memórias nem conteúdo do casal.
- [ ] Verificar a experiência no site completo em uma sessão autorizada: a prévia e o My Browser redirecionaram para autorização por código; nenhum código foi solicitado ou inserido. Não contornar o pareamento.
