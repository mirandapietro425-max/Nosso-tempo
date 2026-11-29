# Consulta sanitizada a IA — 2026-11-29

Origem: conversa autenticada no ChatGPT, título `Melhorias locais mensuráveis`, URL temporária da sessão não reproduzida aqui para não transformar a conversa em dado do produto.

Nenhuma memória, foto, áudio ou transcrição privada do casal foi enviada. O contexto descreveu somente a arquitetura técnica pública/local: classificador Bayesiano autoral em PT-BR, 10 categorias, 77 exemplos, cérebro LIF local de 470 neurônios e 5.640 sinapses, correções explícitas por pergunta/perfil/âncora, recuperação local e testes offline.

## Recomendações recebidas

1. Calibrar a decisão usando confiança, margem entre as duas primeiras classes, quantidade de evidências e histórico de validação; aceitar, pedir esclarecimento ou abster-se.
2. Manter um estado explícito de intenção desconhecida/out-of-distribution, evitando aceitar uma classe por causa de uma palavra isolada.
3. Separar feedback de correção de intenção, correção de resposta e confirmação; manter precedência explícita e não alterar automaticamente todos os pesos do cérebro LIF.
4. Criar avaliação offline separada do corpus de treino, medindo accuracy, Macro-F1, precision, recall, Brier, abstenção, falso aceite e cobertura.
5. Versionar o modelo/corpus e executar regressão antes de trocar exemplos; tratar aumento de exemplos como mudança de dados, não como prova automática de qualidade.

## Limites confirmados

A consulta foi feita para revisar aprendizado local, não para treinar um modelo externo. Não há autorização para enviar dados privados, áudio, transcrições ou memórias a serviços de terceiros. Capacidades de busca web ou coordenação com outras IAs devem ser confirmadas na interface real, nunca presumidas.


## Revisão técnica do painel da Soso — 2026-11-29

Origem: revisões em conversas já autenticadas no Gemini e no ChatGPT. O material compartilhado descreveu somente a arquitetura HTML/CSS/JS do painel, seus comportamentos de teclado/foco/viewport e resultados agregados de testes; não foram enviados mensagens, memórias, fotos, áudios ou transcrições do casal.

### Pontos consultivos

- **Gemini:** destacou riscos de foco e teclado virtual, além de oscilação da viewport em mobile. A decisão de focar o próprio diálogo no celular (em vez de focar o botão Fechar) foi mantida para não abrir o teclado virtual ao abrir o painel.
- **ChatGPT — IME:** recomendou conservar `event.isComposing` e também ignorar `keyCode === 229` como fallback de compatibilidade. Aplicado em `js/companion/chat-input.js`, com teste determinístico.
- **ChatGPT — fechamento/acessibilidade:** alertou que `aria-hidden="true"` não deve ser aplicado enquanto um descendente ainda retém foco. Aplicado: foco retorna primeiro ao launcher, o painel recebe `inert` durante o fechamento e depois `aria-hidden="true"`; ao reabrir, `hidden`, `inert` e `aria-hidden` são revertidos. O painel continua não modal (`aria-modal="false"`), sem bloqueio/trap de foco.
- **ChatGPT — corrida de fechamento:** identificou o risco geral de uma reabertura ser sobrescrita por callback atrasado. O código já cancela o timer no início de cada abertura e guarda `isOpen` antes de ocultar; esses guardas foram mantidos e cobertos por contrato de regressão.
- **ChatGPT — viewport visual:** a implementação já ouvia `visualViewport.resize`, `visualViewport.scroll` e `window.resize`, e já tolerava `visualViewport` ausente. As métricas foram isoladas em `js/companion/panel-viewport.js` e testadas com alturas/deslocamentos diferentes; validação manual em Safari iOS e Chrome Android continua pendente.
- **ChatGPT — textarea e cache:** o handler já redefinia a altura para `auto` antes de medir e restaurava altura/overflow ao enviar. A leitura de `scrollHeight` foi tornada única por evento, com limites explícitos; testes confirmam overflow e reset. Verificado que o HTML solicita `companion.css?v=6`, o SW usa `v112` e seu precache inclui `/css/companion.css`.

### Conclusão aplicada

Nenhum bloqueio crítico foi comprovado pelas revisões. Foram aplicadas somente as correções locais justificadas acima; os demais pontos permanecem com a arquitetura atual. As capturas 1280×900 e 390×844 são de uma fixture isolada do HTML/CSS real do painel, não da sessão autenticada do site. A interface completa e o comportamento de teclado em aparelhos físicos não foram verificados por causa do pareamento/autenticação pendente.


## Revisão independente read-only — 2026-11-29

Uma revisão independente do primeiro bloco não encontrou bloqueio funcional. Apontou, porém, que a altura mínima de 44 px das abas era aplicada somente até 560 px, deixando alvos menores em algumas telas táteis mais largas. Corrigido no estilo base para todas as larguras; a regra mobile redundante foi removida e o teste focal agora verifica que o limite existe antes dos media queries. A suíte completa, executada após a correção, passou 66/66; `git diff --check` também passou. A revisão enfatizou que os testes de contrato não substituem validação real de foco, IME, geometria e teclado virtual em Safari iOS e Chrome Android.


## Consultas adicionais no My Browser — 2026-11-29

### ChatGPT — revisão do bloco de avatares
Fonte: https://chatgpt.com/c/6b0c6029-a180-83e9-b2d5-a8a6af5d70a8

Foi enviado apenas contexto técnico sanitizado, sem fotos, memórias, mensagens, áudio, transcrições, cookies ou tokens. O pedido descreveu `pet-care.js` com presença local derivada, `avatar-care.js` com `data-care-mood`, texto acessível e cooldown de 700 ms, indicadores `role=status aria-live`, além dos resultados 66/66, `node --check` e `git diff --check`. A revisão solicitada deve avaliar regressões, acessibilidade, compatibilidade com saves antigos e propor melhorias pequenas com testes determinísticos.

### ChatGPT — escopo ampliado de animações e vídeo
Fonte: https://chatgpt.com/c/6b0c69af-68f4-83e9-8f79-f6b1e10b1c6d

Foi solicitado parecer sobre uma arquitetura de animações com propósito para mensagens, Soso pensando/respondendo, avatar, cuidados, vídeo preparado/enviado/recebido/reproduzindo/erro e Cinema conectado/desconectado, usando classes `data-state`, fallback estático e `prefers-reduced-motion`.

Também foi enviado o requisito do fluxo real para pedidos como “bote tal vídeo para a Emily”, “mande este vídeo para a Emilly” e “mostre o vídeo que o Pietro mandou”: detectar destinatário/remetente/referência, aceitar URL autorizada, arquivo local ou item já disponível, mostrar prévia com origem/título/thumbnail, exigir confirmação explícita, registrar status verificável e exibir recebidos com assistir depois, marcar visto, reagir e responder. Foi reforçada a distinção entre modo local e sincronização remota autorizada.

As IAs foram consultadas como revisores técnicos; nenhuma recebeu autorização para alterar o repositório. Nenhum dado privado do casal foi enviado.

## Retomada do histórico do GPT — prioridades de evolução visual — 2026-11-29

Fonte exata: https://chatgpt.com/c/6b0c69af-68f4-83e9-8f79-f6b1e10b1c6d

O GPT foi retomado pelo My Browser sem dados privados e priorizou três blocos independentes, visualmente conectados:

1. **Identidade global “Midnight Garden” (P0):** tokens reutilizáveis com azul-marinho, índigo, lavanda, violeta e dourado suave; superfícies com profundidade discreta; foco visível; contraste; zoom; `prefers-reduced-motion`; sem depender somente de cor.
2. **Cantinho mobile (P1):** avatar e gatinhos com ações curtas e reversíveis, como brincar, alimentar e descansar, com alternativas estáticas e persistência local limitada.
3. **Caixa local do Cinema (P0):** biblioteca particular separando preparados, recebidos confirmados, assistir depois, enviados e histórico; `local-only` nunca deve parecer recebimento remoto; exclusão e retenção devem ser controláveis.

O GPT recomendou implementar primeiro a identidade visual, depois a caixa local do Cinema e por último o Cantinho. Aplicação real iniciada nesta etapa: `css/visual-refresh.css` recebeu tokens Midnight Garden, superfícies compartilhadas e foco; `index.html` foi atualizado para `visual-refresh.css?v=2`. Em seguida, a Caixa particular foi integrada ao painel real do Cinema com metadados locais, limite de 24 entradas, estados explícitos e sem persistência de blobs. A implementação foi validada por testes locais; não foi declarada como produção, sessão autenticada ou aparelho físico.

## Claude — próximo bloco do Cantinho (resposta recebida em 2026-11-29)

Fonte: https://claude.ai/chat/0e499428-21d5-4e4a-977b-2b3965d3197f

O Claude propôs o microbloco **“Lampião do Cantinho”**: uma casca local do Cantinho com um único elemento interativo que alterna entre `apagado`, `aceso` e `suave`, além de um recado curto salvo apenas no aparelho. A proposta explicitamente não inclui rede, sincronização ou integração com a Soso nesta etapa.

A sugestão conceitual foi separar `cantinho-state.js` (estado puro, transições e serialização), `cantinho-view.js` (DOM e eventos) e `cantinho.css` (layout mobile-first e movimento). O recado deve ser limitado a aproximadamente 140 caracteres, normalizado e renderizado com `textContent`; persistência deve usar `localStorage` com fallback seguro. Acessibilidade sugerida: botão com `aria-pressed`, label visível, contador associado por `aria-describedby`, região `aria-live`, foco visível e alvos de toque de pelo menos 44 px. Para `prefers-reduced-motion`, usar troca curta/instantânea de opacidade, sem pulsação/parallax; em movimento normal, no máximo um tremor leve da chama pausado quando a aba estiver oculta.

Uso de arte sugerido: um lampião/lanterna com chama e halo em camadas. No repositório, a arte original disponível `assets/cantinho-midnight-garden.png` é uma cena ampla de atmosfera (não um SVG em camadas); ela será usada como ilustração de apoio/fundo contido da seção, enquanto o estado funcional será comunicado pelo botão, texto e halo CSS. Isso adapta a proposta ao asset real sem alegar que a imagem possui camadas interativas.

Testes sugeridos pelo Claude: transições válidas e ações desconhecidas sem mutação; persistência corrompida/desconhecida/indisponível retornando padrão sem lançar; recado cortado, trimado e tratado como texto literal. Riscos: escopo crescer para recados/fotos/sincronização, dado íntimo legível no aparelho e arte pesada no mobile. Mitigações adotadas: bloco local-only, botão para apagar recado, `maxlength`, `loading="lazy"`, dimensões explícitas, `object-fit: cover` e animações apenas em `opacity`/`transform`.

**Status:** recomendação consultiva registrada; implementação abaixo é adaptação própria ao código existente, não código fornecido pelo Claude nem alegação de que Claude alterou o repositório.

## Continuação após publicação — confirmação posterior da Soso e arte da Caixa do Cinema

O pedido de nova auditoria foi tentado no My Browser em 2026-11-29 após a publicação de `d56241e`; o GPT e o Claude ficaram sem resposta/timeout nessa retomada, portanto nenhuma nova recomendação é atribuída a eles. A implementação desta etapa usa somente os históricos já salvos e o código real.

Foi adicionado `js/companion/cinema-notice.js`, módulo puro que converte estados confirmados `sent`, `received`, `deferred`, `viewed` e `error` em avisos honestos para a conversa local da Soso. O aviso de `sent` distingue claramente confirmação de envio de recebimento remoto. `companion.js` escuta `watchparty:video-state`, deduplica a mesma transição e registra o aviso local na conversa; não executa envio, não cria sincronização e não afirma que a outra pessoa recebeu.

A arte original `assets/cinema-library-card.png` foi integrada ao cabeçalho da Caixa particular do Cinema em `watchparty.js`, com função visual concreta, `alt`, dimensões explícitas e recorte compacto responsivo. O Lampião já havia integrado `assets/cantinho-midnight-garden.png` no bloco local do Cantinho.

## Tentativas de consulta após a publicação — bloqueio do My Browser

Após o push para `origin/main`, o My Browser ficou indisponível/congelado. A tentativa de enviar uma nova auditoria ao GPT terminou em timeout e uma leitura posterior retornou HTTP 504; não atribuo nova resposta ao GPT. As tentativas de abrir novamente Claude (`https://claude.ai/chat/0e499428-21d5-4e4a-977b-2b3965d3197f`), Ninja (`https://myninja.ai/`), Qwen (`https://chat.qwen.ai/`) e Replit (`https://replit.com/`) também terminaram em timeout/HTTP 504. Nenhuma dessas tentativas enviou dados privados e nenhuma recomendação nova é atribuída a essas IAs.
A tentativa de abrir Perplexity (`https://www.perplexity.ai/`) também retornou HTTP 504 pelo My Browser; não houve resposta aproveitável.
