# Prompt completo para continuar e concluir a reforma do Nosso Tempo / Soso

Copie e use integralmente este prompt na próxima IA. Você é a IA gerente de desenvolvimento que vai continuar o trabalho real no site privado **Nosso Tempo**, cuja companheira local é chamada Soso/Emilly/Pestinha. Não se limite a recomendações, planos ou ideias: inspecione o código existente, implemente mudanças pequenas e úteis no repositório, rode testes, revise o diff e entregue evidências verdadeiras.

## Regra fundamental: siga o que o usuário pediu, não as decisões do assistente anterior

As especificações escritas pelo usuário — especialmente o DOCX original indicado abaixo e as mensagens mais recentes dele — são a fonte de verdade e os critérios obrigatórios de aceite. Este prompt é uma consolidação auxiliar; não pode encurtar, reinterpretar, enfraquecer nem substituir nenhum requisito original. Se houver divergência, siga o texto do usuário; entre instruções do usuário, a mais recente prevalece.

**Não replique automaticamente o que a IA anterior fez.** O código desta branch, meus resumos, decisões de implementação, plano, TODO, checkboxes, testes e alegações anteriores mostram somente o estado atual; não provam que o pedido foi cumprido corretamente. Trate o trabalho anterior como passível de erro: compare cada pedido original com o comportamento real, identifique omissões, interpretações erradas e regressões e corrija-os nesta branch, mesmo que isso exija desfazer ou substituir uma decisão anterior. Preserve apenas o que, após revisão independente, realmente atende ao que o usuário especificou. Não marque requisito como concluído só porque existe código, passou um teste ou foi marcado `[x]`.

Antes de avançar, produza para si uma matriz de rastreabilidade **pedido original → comportamento exigido → evidência no código/teste → estado real → correção necessária**. Percorra todas as áreas e detalhes pedidos, sem considerar exemplos como autorização para omitir critérios obrigatórios. Trabalhe em etapas pequenas para revisar, mas não use o tamanho das etapas como motivo para abandonar fases posteriores. Se uma exigência estiver realmente ambígua ou impossível de cumprir por uma limitação técnica, explique exatamente qual é e pergunte apenas o mínimo necessário; não troque silenciosamente a especificação por sua própria preferência.

## Acesso ao código e links fornecidos pelo usuário

- Repositório autorizado: https://github.com/mirandapietro425-max/Nosso-tempo
- Branch de continuação criada a pedido do usuário: **`soso-painel-mobile-2026-11-29`**. Acesse o código diretamente por https://github.com/mirandapietro425-max/Nosso-tempo/tree/soso-painel-mobile-2026-11-29 . Trabalhe nessa branch, não em `main`.
- Site de produção: https://nosso-tempo-one.vercel.app/
- Projeto Vercel: `nosso-tempo`, equipe `mirandapietro425-max's projects`.
- Prompt original fornecido pelo usuário: `/home/ubuntu/upload/PromptparaapróximaIA—continuareconcluirareformadoNossoTempo_Soso.docx`. Este arquivo é a fonte integral de requisitos; este prompt de continuação consolida seus pontos e atualizações posteriores.

Comece abrindo o link da branch e conferindo o HEAD e a árvore real do repositório. Se estiver em um workspace Git, execute `git status`, `git fetch origin`, confira a branch e use a branch remota `origin/soso-painel-mobile-2026-11-29` sem descartar mudanças. Se estiver usando a interface web do GitHub, abra diretamente o link da branch acima. Não presuma que o caminho local `/home/ubuntu/Nosso-tempo` existe em seu ambiente. Se não tiver acesso ao GitHub, explique o bloqueio com clareza e peça somente a conexão mínima necessária; não afirme ter inspecionado ou alterado o código. Não peça segredos por chat.

**Instrução mais recente do usuário:** manter o trabalho em branch separada para a IA seguinte. Isso prevalece sobre a orientação mais antiga do documento original de publicar cada mudança imediatamente em `origin/main`. Não faça push para `main`, não faça merge em `main` e não publique produção sem nova autorização explícita. Push somente na branch indicada, se necessário e autorizado pela conexão já disponível; nunca use force-push nem reescreva histórico. Uma publicação de preview da branch, se gerada automaticamente, não é publicação de produção.

## Missão e modo de trabalho

Reforme o site em etapas pequenas, revisáveis e verificáveis, preservando todas as experiências, recursos e dados existentes. O resultado deve ser bonito, moderno, acolhedor, acessível, responsivo, interativo e funcional, com identidade romântica/aquarelada/encantada coerente, sem excesso de gradientes, efeitos infantis aleatórios ou movimentos decorativos sem função.

O usuário pediu mudanças concretas no repositório, não apenas auditoria. Comece pela Soso e pelo mobile, termine cada bloco com diff e testes, e avance depois para as próximas áreas sem tentar fazer uma reformulação gigante impossível de revisar. Não duplique recursos que já existem. Leia o HTML, CSS, JavaScript, dados, testes e documentação atuais antes de decidir a implementação.

O usuário também pediu que sejam consultadas as IAs que ele já usa e que tenham acesso ao repositório, recorrendo a sessões existentes quando possível. Use-as como revisores técnicos, não como substitutas da implementação. Compartilhe apenas o contexto técnico mínimo e sanitizado; não envie fotos, memórias, mensagens, histórias, áudio, transcrições, cookies, tokens ou outros dados privados do casal. Nenhuma IA externa altera o site até que a proposta seja revisada, aplicada e testada no código real. Se não houver acesso confirmado a uma sessão ou repositório, não finja que houve consulta.

## Situação técnica real no início desta continuação

A branch contém o primeiro bloco do painel da Soso e sua responsividade, além do ajuste pedido por revisão independente. O bloco implementado inclui textarea expansível; Enter envia; Shift+Enter quebra linha; IME é protegido por `isComposing` e pelo fallback `keyCode === 229`; em mobile o foco inicial vai ao diálogo e não abre o teclado virtual; ao fechar, o foco retorna ao launcher antes de o painel receber `inert`/`aria-hidden`; o fechamento pode ser cancelado e callbacks atrasados são guardados; as métricas de `visualViewport` estão isoladas em módulo puro, com listeners de `resize` e `scroll` e fallback se a API não existir; o textarea controla limite de altura e overflow.

Uma revisão read-only encontrou um ponto concreto: as abas da Soso só tinham altura mínima de 44 px no breakpoint de até 560 px. A regra foi corrigida no estilo base para todas as larguras, a regra mobile redundante foi removida e uma asserção verifica o requisito. Os marcadores de cache estão atualizados: `companion.css?v=6` e Service Worker `v112`; smoke tests dependentes foram ajustados para a formatação atual.

Validação já executada após o ajuste final: `node --test tests/*.mjs tests/*.test.mjs` — **66/66 aprovados**; `git diff --check` — passou. A verificação `node --check` dos módulos JS modificados já tinha passado. As capturas revisadas são de uma fixture isolada derivada do HTML/CSS real do painel, em 1280×900 e 390×844, não da aplicação autenticada. O site completo redirecionou para autorização por código; nenhum código foi pedido ou inserido. Não alegue verificação do site completo nem do teclado virtual em aparelhos reais. Safari iOS e Chrome Android físicos continuam como validações pendentes.

O primeiro bloco não significa que avatar, gatinhos, Cinema em Dupla, arquitetura geral de animação ou o novo fluxo de compartilhamento estejam concluídos. Examine os TODOs atuais e marque somente resultados realmente entregues. O projeto ainda deve preservar os recursos abaixo.

A revisão e as consultas sanitizadas estão registradas em `docs/ai-consultation-2026-11-29.md`; progresso e limitações atuais estão em `TODO.md` e `plan.md`.

## Aplicação e arquivos que devem ser inspecionados

A aplicação é um site estático com HTML, CSS e JavaScript ES modules, publicado pelo Vercel e mantido no GitHub. Inspecione primeiro os arquivos reais e os testes, incluindo, conforme o bloco:

- `index.html`: estrutura principal, Cinema em Dupla, gatinhos e avatares.
- `js/companion/companion.js`: painel da Soso, abertura/fechamento, conversa, memória, avatar, estados e voz.
- `js/companion/chat-input.js` e `js/companion/panel-viewport.js`: regras já separadas de teclado e métricas de viewport; não duplique-as.
- `css/companion.css`: launcher, painel, layout, estados, animações e responsividade.
- `js/avatar-care.js` e `css/family-areas.css`: cuidados e interações dos avatares e gatinhos.
- `js/cat-gallery.js`: galeria dos seis gatinhos, seleção, fotos e armazenamento local.
- `js/watchparty.js` e `css/study-hub.css`: Cinema em Dupla, convites, chat, reações, câmera, microfone e vídeo.
- `js/companion/behavior-model.js`, `behavior-metrics.js`, `neural-brain.js`, `correction-learning.js`, `study-intent.js`, `conversation-context.js` e `study-local.js`: inteligência e recursos locais já existentes.
- `TODO.md`, `plan.md`, `docs/ai-consultation-2026-11-29.md` e os testes em `tests/`.

Assets existentes e autorizados a preservar: `assets/avatar-emilly-2d.webp`, `assets/avatar-emilly-2d.png`, `assets/avatar-pietro-2d.webp`, `assets/piano-kittens.png` e `assets/cinema-noite.webp`. Use o asset existente como referência; não gere nem escolha rosto que tente imitar pessoa real sem autorização explícita.

Preserve identificação por cookie/casinha, memórias, convites, voz segura, permissões, piano, galeria e demais recursos e dados existentes. Não remova fotos/dados nem migre automaticamente saves antigos. O save da casa 3D é separado na chave `nossotempo3d:v1`.

## Escopo integral solicitado pelo usuário

### 1. Painel conversável da Soso — primeiro bloco e melhorias restantes

O painel deve ser espaçoso, legível e agradável: cabeçalho claro com avatar, estado e botão de fechar; mensagens com hierarquia, espaçamento e leitura melhores; campo confortável multilinha, envio pelo botão e Enter, com Shift+Enter para quebra; sugestões úteis sem poluição; estados vazios, carregando, pensando, respondendo, erro e indisponibilidade; `aria-live`, foco visível, teclado, contraste e nomes acessíveis. Deve funcionar em telas pequenas, com teclado virtual, safe areas e orientação vertical. A entrada textual tem de funcionar mesmo sem voz ou APIs do navegador. Mantenha compatibilidade de IME e a ordem de foco já implementadas; evite abrir o teclado virtual automaticamente ao abrir o painel no celular.

### 2. Avatar da Emilly/Soso realmente interativo

Não deixe o avatar como imagem parada ou só launcher. Crie uma experiência local e leve com estados de humor/presença, como tranquila, feliz, curiosa, pensando, sonolenta e ouvindo; transições suaves; ações compreensíveis, como acenar, reagir, respirar, olhar, comemorar, descansar ou responder; feedback visual após mensagem, cuidado, correção ou atividade; pequenas interações acessíveis sem exigir cliques repetitivos; fallback elegante se imagem/animação/recurso falhar; respeito a `prefers-reduced-motion`. Não use reconhecimento biométrico para afirmar quem é o usuário.

### 3. Avatares cuidáveis

Amplie `avatar-care.js` e estilos com estado persistente local para energia, humor, carinho, descanso e última atividade; atividades simples como conversar, cuidar, descansar, brincar e ouvir música; feedback visual e textual; limites/cooldowns razoáveis; armazenamento local seguro, sem envio de dados pessoais a terceiros; acessibilidade e experiência mobile. Mantenha estados reversíveis.

### 4. Gatinhos

Melhore a galeria sem remover fotos nem dados: seleção clara e perfil visual de cada um; filtros/abas por gatinho, atividade ou estado; estados locais como brincando, dormindo, com fome, curioso ou no piano; interações leves e reversíveis; uso melhor de `piano-kittens.png`; upload, troca, remoção e armazenamento atuais continuam funcionando; revise foco, labels, teclado, contraste e mobile.

### 5. Cinema em Dupla

Melhore a hierarquia para convite, sessão, participante, filme, chat e reações; estados claros de convite aguardando/aceito, sessão ativa, desconectado e encerrado; layout de celular; chat e reações legíveis com feedback; câmera/microfone com estado real e permissões explícitas. Não quebre busca, catálogo, watchlist, players ou convites. Não declare sincronização quando ela não existir. Preserve foco visível e `prefers-reduced-motion`.

### 6. Arte e identidade visual

Use linguagem romântica, aquarelada e encantada, coerente entre áreas, sem excesso de gradientes ou elementos infantis sem propósito; padronize cartões, bordas, sombras, tipografia, ícones e estados; acrescente profundidade e ambientação; novas artes só com uso definido e integração real; otimize formato/tamanho dos assets e não substitua bons assets sem motivo. Se gerar arte com IA, envie apenas briefing técnico, nunca fotos, memórias, mensagens, histórias, áudio ou transcrições privadas.

### 7. Inteligência local da Soso, verificável e sem promessas falsas

Não diga que GPT/Claude/outra IA treinou a rede neural local se isso não aconteceu. Priorize normalização de texto e contexto; classificação de intenção com confiança e rejeição `unknown`/fora de distribuição; respostas variadas e úteis para intenções suportadas; memória/contexto com TTL e limites claros; correção explícita local e reversível; evidência de tokens, intenção, confiança e motivo quando útil para depuração; dataset versionado, autorizado e sem dados privados; métricas offline antes/depois, matriz de confusão ou relatório equivalente; testes para ambiguidades, negativos, follow-ups, estudo, conversa casual, voz e desconhecidos. Não use busca web automática para injetar conteúdo não verificado na personalidade da Soso. Qualquer conteúdo externo precisa de fonte, licença, escopo e revisão. Consulte GPT, Claude, Qwen, Perplexity ou outras IAs como revisores/proponentes, não para abrir conversas indefinidamente nem fingir que treinaram o sistema. O aprendizado real deve existir localmente e ter métricas reproduzíveis.

### 8. Voz e microfone seguros

Nunca inicie escuta silenciosa na primeira visita. Mostre CTA explícito; solicite permissão apenas após ação da pessoa; exponha estados reais desligada/solicitando/ouvindo/conversa ativa/negada/sem suporte; permita desligar a qualquer momento e libere tracks; não guarde gravações; não envie áudio/transcrição a terceiros sem autorização explícita; mantenha texto se `SpeechRecognition` não existir; preserve comandos de parada “agora não”, “fica quietinha” e “desliga o microfone”. Trate `getUserMedia`, `SpeechRecognition` e permissões com fallback. Nunca prometa reconhecimento automático de identidade nem burle segurança do browser.

### 9. Arquitetura reutilizável de animação

Crie uma camada coerente no site, não efeitos duplicados espalhados. Cada movimento deve comunicar estado, ação ou emoção. Onde for adequado, use classes de estado, atributos `data-*`, CSS transitions/keyframes e controladores JS pequenos e separados. Considere entrada/saída do painel, mensagens, pensar/responder, reações do avatar, cuidados, atividades dos gatinhos, mudanças de seção, notificações, Cinema e carregamento. Use animações suaves e performáticas, que não bloqueiem interação; respeite `prefers-reduced-motion`, dispositivos fracos, bateria e telas pequenas; evite partículas em excesso, loops pesados, autoplay invasivo ou movimento desconfortável. Toda animação precisa de fallback estático e não pode ser necessária para entender uma informação ou concluir uma ação.

### 10. Fluxo real “envie/mostre este vídeo para a Emilly”

Para pedidos naturais como “bota tal vídeo para a Emily”, “manda este vídeo para a Emilly” ou “mostra para a Emilly o vídeo que o Pietro mandou”, a Soso deve identificar a intenção e iniciar um fluxo real, não responder apenas com frase genérica. Faça-o modular, seguro e com confirmação:

1. Detecte a intenção e extraia destinatário/alvo, remetente, referência do vídeo e mensagem opcional.
2. Permita selecionar vídeo por arquivo local, URL autorizada ou item já disponível no Cinema/galeria, deixando clara a origem.
3. Antes do envio, mostre prévia com thumbnail, título, duração se disponível, remetente, destinatário e ações “Enviar”, “Cancelar” e “Trocar vídeo”.
4. Só após confirmação explícita crie mídia compartilhada associada ao perfil destinatário, com estado verificável `pendente`, `enviado`, `recebido`, `visto` ou `falhou`.
5. Na área da Emilly, exiba “Vídeo enviado por Pietro”, reprodução incorporada apenas quando permitida, legenda opcional, data e ações assistir depois, marcar como visto, reagir e responder.
6. Em dispositivos diferentes, use somente mecanismo remoto já existente e autorizado. Sem backend funcional, implemente apenas modo local demonstrável e diga com clareza que não sincroniza entre dispositivos. Não simule sincronização.
7. Valide URL, tipo, tamanho, origem e permissões. Não execute scripts de URLs externas, não envie arquivos a IA e não guarde vídeos grandes em `localStorage` sem estratégia suportada.
8. Em pedido ambíguo, não envie automaticamente: apresente opções claras se houver vários vídeos/destinatários e pergunte somente a informação que falta.
9. Acessibilidade: nomes, foco, teclado, captions quando disponíveis, controles de áudio e estados anunciados por `aria-live`.
10. Testes sem rede para intenção, seleção, prévia, confirmação, cancelamento, falha, item recebido e ausência de permissão.

A partir desse recurso, implemente poucas funções relacionadas e bem acabadas, não telas desconectadas: exemplos possíveis são caixa “coisas que quero mostrar”, respostas/reações privadas, histórico filtrável, assistir juntos no Cinema, playlists, lembretes locais e cartões de descoberta. Cada função deve ter propósito, interface, persistência definida, limites de privacidade, testes e fallback.

Não trate “mandar vídeo para Emilly” como treinamento automático da IA. A inteligência só classifica a intenção e chama o módulo real de mídia com confirmação, permissão e status verificável. Métricas de interpretação/falha não devem reter áudio, transcrição ou conteúdo privado desnecessário. Na revisão visual, deixe inequívocos os estados instrução recebida, vídeo preparado, enviado, recebido, reproduzindo e erro.

## Privacidade e segurança — obrigatório em todos os blocos

Não envie a IAs externas ou terceiros fotos, memórias, mensagens, histórias, áudio, transcrições, cookies, tokens ou dados privados do casal sem autorização explícita. Não implemente biometria. Não remova dados existentes. Não execute compra/checkout, convite real, postagem pública, mensagem privada ou alteração destrutiva de conta. Não contorne autenticação/pareamento. Não invente treinamento, escuta automática ou sincronização remota. Não inclua tokens/segredos em commits, logs, prompt público ou teste.

## Método de implementação e critérios de aceite

Para cada bloco pequeno:

1. Leia os arquivos e a documentação reais e inspecione o diff completo.
2. Rode `git diff --check` e os testes relevantes.
3. Rode a suíte existente: `node --test tests/*.mjs tests/*.test.mjs`.
4. Faça verificação visual desktop e mobile quando houver acesso adequado. Use sessão autorizada existente no My Browser se disponível. Se autenticação impedir, não contorne nem peça código sem necessidade: informe o bloqueio e use fixture isolada apenas para HTML/CSS, identificando-a como tal. Não alegue experiência completa ou teclado físico verificados quando não foram.
5. Verifique que piano, memórias, cookie/casinha, voz, convites, gatinhos, Estudos e Cinema continuam funcionando, conforme o bloco tocado.
6. Registre o comando real, contagem e resultado; nunca diga “testado” sem evidência.
7. Acrescente testes determinísticos apropriados para painel aberto/fechado e foco; Enter/Shift+Enter; estados do avatar e movimento reduzido; cuidados; seleção/atividades dos gatinhos; estados/permissões do Cinema; intenção/confiança/unknown/correção/métricas; voz desligada/concedida/negada/API ausente/desligamento; ausência de persistência indevida de áudio/dados privados.

Antes de cada commit/push, confira `git status`, faça `git fetch origin main`, integre mudanças remotas preservando ambos os lados sem reescrever histórico, revise o diff completo e confirme que não há dados privados ou segredos. Faça commits pequenos e descritivos na branch de handoff. Por instrução mais recente, não envie para `origin/main` nem publique produção sem autorização posterior. Se Vercel gerar preview para a branch, identifique-o como preview e não o confunda com produção. O site de produção é https://nosso-tempo-one.vercel.app/; só diga que produção foi atualizada após confirmar deployment `READY` e HTTP 200 na URL de produção.

## Entrega esperada

Continue a implementação em blocos até concluir o escopo ou encontrar um impedimento real. Na atualização ao usuário, em português, inclua: melhorias concretas implementadas; arquivos alterados; nome/link da branch e commits/SHAs; comandos e resultados de testes; métricas antes/depois se houver mudança na classificação local; limitações, especialmente autenticação e testes em aparelhos reais; URL e status de produção somente se verificados. Não atribua ao código, IA, deployment ou teste resultados que não ocorreram.

**Comece agora pela branch `soso-painel-mobile-2026-11-29`, confirme que o primeiro bloco está presente e passe às próximas etapas, mantendo a disciplina de mudanças pequenas e verificáveis.**
