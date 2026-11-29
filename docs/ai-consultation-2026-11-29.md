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
