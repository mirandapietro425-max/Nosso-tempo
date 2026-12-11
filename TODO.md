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
- [x] Apresentar a inteligência de estudos numa interface neutra: retirar a arte do Estúdio e as referências ao apelido/personagem somente nessa área, reaproveitando o mesmo classificador de intenções, conhecimento local, conversa, fichas e timer; consulta externa continua opt-in e envia apenas a pergunta atual.
- [x] Adicionar smoke test da interface e ampliar o workflow para validar PRs destinados à `main`; atualizar o cache offline para `v120`.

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

## Soso — avatar e gatinho visual no painel (bloco concluído; 2026-11-29)
- [x] Integrar o avatar ilustrado gerado por IA no launcher e no cabeçalho do painel sem substituir o `data-component="avatar"`, o rótulo acessível ou os estados existentes.
- [x] Integrar o gatinho ilustrado gerado por IA no botão real de carinho, mantendo a ação local existente; não criar persistência, rede ou sincronização nova.
- [x] Pré-carregar os PNGs no Service Worker `v114`, manter os assets transparentes e aplicar `object-fit: contain`; o movimento continua vindo apenas dos estados já existentes e permanece compatível com `prefers-reduced-motion`.
- [x] Testar existência dos assets, markup/alt vazio para imagens decorativas, cache v114, sintaxe e suíte completa: 94/94.
- [x] Preservar saves legados sem campo de humor/ação, normalizar ações desconhecidas e manter apenas a presença como `role=status aria-live=polite`; a reação visível não cria um segundo anúncio. Teste determinístico incluído; suíte completa passou 96/96.
- [ ] Conferir visualmente em sessão autenticada e em aparelhos físicos; não foi feito nesta etapa.

## Soso — estados interativos do avatar (bloco concluído; 2026-11-29)
- [x] Implementar máquina pura sem persistência, rede, cookies, storage ou microfone para `tranquila`, `feliz`, `curiosa`, `pensando`, `sonolenta` e `ouvindo`; o estado `ouvindo` é somente visual.
- [x] Integrar toque/clique/Enter/Espaço via o botão existente, foco/blur, Escape e timers injetáveis sem quebrar drag, abertura/fechamento do painel ou `motion-state.js`; `sonolenta` só sai por interação explícita.
- [x] Atualizar `data-avatar-state`, `aria-label` dinâmico e região `aria-live="polite"` somente quando o estado muda; adicionar feedback estático para os seis estados e fallback `prefers-reduced-motion`.
- [x] Testar transições válidas/inválidas, retorno temporizado, acessibilidade, ausência de APIs externas e CSS reduzido; suíte completa passou 95/95, `node --check` e `git diff --check` passaram.
- [ ] Conferir comportamento do launcher em sessão autenticada, Safari iOS, Chrome Android e aparelhos físicos; ainda não foi realizado e não deve ser alegado.

## Gatinhos — seleção e estados locais (bloco concluído; 2026-11-29)
- [x] Adicionar seleção de estado por gatinho sem alterar a galeria de fotos: `curioso`, `brincando`, `dormindo`, `fome` e `piano`.
- [x] Persistir somente a seleção/estado na chave local separada `nt-cat-gallery-states-v1`; fotos continuam na chave existente, sem upload, rede ou sincronização.
- [x] Exibir estado textual, controles com `aria-pressed`, grupo nomeado, foco visível e fallback de `prefers-reduced-motion`.
- [x] Preservar a ordem DOM histórica dos controles de foto e validar com testes focais e suíte completa: 97/97; sintaxe e `git diff --check` passaram.
- [ ] Conferir visualmente os seis cartões em sessão autenticada e aparelhos físicos; ainda não foi realizado.


## Cinema em Dupla — prévia local e estados visuais (bloco concluído; holdout pendente)
- [x] Integrar a arte `cinema-inbox-placeholder.webp` como miniatura de contingência dos convites recebidos; usar texto alternativo descritivo, ocultar a imagem se a própria contingência falhar e incluir o arquivo no cache offline. A WebP RGBA 512×512 substituiu o PNG intermediário de 2048×2048; testes do fallback passaram.
- [x] Implementar seleção local explícita com prévia reproduzível, indicação `local-only`, cancelamento/troca e revogação da URL temporária ao cancelar, trocar, fechar ou descarregar a página; não persistir blobs, não chamar o fluxo remoto com mídia local e não exibir sincronização. O YouTube só envia após confirmar o mesmo rascunho e destinatário; testes do lease, do guard e do fluxo passaram.
- [x] Adicionar controlador pequeno para `data-state` em estados reais de Soso, avatar, vídeo e Cinema, com fallback, acessibilidade e `prefers-reduced-motion`; ligar `sent`/`received`/`connected` apenas a eventos confirmados. O adaptador remoto informa snapshots só após resposta HTTP e permite detectar recuperação do polling sem renderizar novamente dados iguais.
- [x] Implementar a Caixa particular dentro do painel real do Cinema: repositório local de metadados com limite de 24 itens, estados `prepared`, `sent`, `received`, `saved`, `viewed` e `error`, modo `local-only` explícito, ações de marcar visto/excluir e sem cópia automática de blobs locais. Convites recebidos só entram após o snapshot do fluxo remoto; links externos permanecem protegidos por `noopener noreferrer`.
- [x] Validar o bloco com 22 testes do Cinema, `node --check js/watchparty.js js/companion/watchparty-library.js` e `git diff --check`; a suíte global passou em 99/99 antes deste bloco e deve ser repetida após a próxima integração visual.
- [ ] Conferir visualmente a Caixa em sessão autenticada e em aparelhos físicos; a implementação foi verificada por contratos e testes locais, não em produção ou hardware real.
- [ ] Avaliar a classificação local em conjunto holdout separado do corpus de treino antes de alterar limiares ou exemplos; manter resultados, semente e critérios reproduzíveis.
- [ ] Se for desejado, ligar a confirmação posterior à conversa da Soso; atualmente a resposta inicial informa corretamente que a prévia está pronta e que nada foi enviado, e o Cinema mostra o estado do convite depois do clique.
- [x] Executar o baseline holdout separado em `docs/behavior-holdout-2026-11-29.md`: 24 casos novos, accuracy 0,4583, macro-F1 0,3983, coverage 0,2917 e abstenção 0,7083. Nenhum exemplo, limiar ou dado privado foi alterado durante a medição.
- [ ] Melhorar a generalização do classificador somente após comparar o baseline holdout com uma versão alterada no mesmo conjunto, mantendo o holdout fora do treino.

## Cantinho — Lampião local (bloco concluído; validação visual pendente)
- [x] Implementar `js/cantinho-state.js` como módulo puro com estados `apagado`, `aceso` e `suave`, recado local limitado a 140 caracteres, serialização versionada e fallback seguro para JSON/storage inválidos.
- [x] Integrar `js/cantinho-view.js` antes das áreas de gatinhos e avatares, com botão `aria-pressed`, label visível, contador associado, `aria-live`, apagar recado e aviso explícito de que não há rede nem sincronização.
- [x] Integrar `assets/cantinho-midnight-garden.png` como arte atmosférica original de apoio, com `alt`, dimensões explícitas e carregamento lazy; o estado funcional continua comunicado por texto e halo CSS, sem alegar camadas interativas na arte.
- [x] Adicionar `css/cantinho.css` com tokens Midnight Garden, alvos táteis, foco visível, layout mobile-first, `prefers-reduced-motion` e pausa quando a aba fica oculta; incluir a folha no precache existente.
- [x] Testes focais do estado: 4/4; suíte completa: 105/105; `node --check` dos módulos tocados e `git diff --check` passaram.
- [ ] Conferir visualmente o bloco em sessão autenticada nas larguras 360, 390 e 768 px e em aparelho físico; essa validação não foi realizada nesta etapa.

## Soso — confirmação posterior do Cinema (bloco em andamento)
- [x] Converter estados confirmados do Cinema em avisos locais honestos da Soso, distinguindo `sent` de `received` e deduplicando transições repetidas.
- [x] Integrar `cinema-library-card.png` como cabeçalho visual compacto da Caixa particular, sem usar a arte para alegar sincronização.
- [ ] Validar visualmente os avisos na conversa e a Caixa em sessão autenticada e em aparelhos físicos.

## Soso — Groq opcional (bloco 1: endpoint isolado; 2026-11-29)
- [x] Consultar o GPT pelo My Browser; recomendou começar pela rota serverless isolada, sem UI. Aplicar apenas este primeiro bloco antes da interface.
- [x] Adicionar `api/soso-groq.js` usando o Web `Request` handler para validar os bytes originais do corpo antes do JSON; POST autenticado, mesma origem (host e protocolo), `consent: true`, allowlist estrita, 8 KB/2.000 caracteres, pergunta atual apenas, timeout de 15 s, resposta lida sob limite, `no-store` e erros genéricos. A rota fica desligada salvo `GROQ_ENABLED=true`; chave exclusivamente no servidor.
- [x] Adicionar `tests/soso-groq-route.mjs` com `fetch` simulado; inclui validação de bytes crus, sessão/origem/protocolo/consentimento/campos extras, limites, resposta válida e falhas sem rede real.
- [x] Validar: teste focal aprovado, suíte completa 109/109, `node --check api/soso-groq.js tests/soso-groq-route.mjs` e `git diff --check` aprovados.
- [x] Implementar e enviar a `origin/main` (commits `a0970ef` e `977efc9`) o controle opcional: somente perguntas digitadas comuns, após clique e confirmação com o texto exato; não inclui histórico, contexto, memórias, fotos ou áudio e bloqueia sinais comuns de conteúdo pessoal/do casal, voz e estudo. `GROQ_ENABLED=true` foi salvo em Production; nenhuma pergunta real foi enviada.
- [x] Confirmado no Vercel: deployment `dpl_9hpzZ9DgDyGPSJK6AaYdYJ2ajfi2` do commit `6e6f5a4` ficou `READY` em Production após salvar `GROQ_ENABLED=true`. Nenhuma pergunta real foi enviada.


## Soso — adaptador externo isolado (bloco 2; 2026-11-30)
- [x] Criar `js/companion/external-ai.js` isolado e desligado por padrão; só envia com opt-in explícito e consentimento aprovado em cada envio válido. Payload allowlisted contém somente `consent` e a pergunta atual; timeout injetável de 15 s, sem retry, parsing JSON limitado e validação estrita de `{answer: string}`; resposta remota é texto inerte.
- [x] Adicionar `tests/external-ai.test.mjs` com fetch e consentimento simulados: desligado, recusa, pergunta inválida, payload exato, consentimento por envio, resposta/campos inválidos, content-type, corpo excessivo, HTTP/rede e timeout; sem chamada real.
- [x] Validar: teste focal 15/15, rota Groq simulada aprovada, suíte completa `node --test tests/*.mjs tests/*.test.mjs` aprovada 124/124, `node --check` dos arquivos novos e `git diff --check` aprovados.
- [ ] O adaptador segue opt-in; nenhuma pergunta real foi enviada. `GROQ_ENABLED=true` foi salvo apenas em Production e o deployment correspondente ficou `READY`. O segredo HMAC dedicado está configurado em Production; Preview não está confirmado. A configuração ZDR da conta Groq ainda não foi verificada; as fontes oficiais descrevem a possibilidade de registro por até 30 dias se ZDR não estiver ativo.

## Soso — limitador compartilhado (bloco 3; 2026-11-30)
- [x] Implementar limitador Upstash REST server-side com `INCR`, `EXPIRE ... NX` e `PTTL` em `/multi-exec`, chave HMAC opaca por conta allowlisted, limite de 5 solicitações/60 segundos, timeout, limite de resposta, sem retry e falha fechada; aceitar os nomes gerados pela integração (`UPSTASH_REDIS_REST_KV_REST_API_URL` e `UPSTASH_REDIS_REST_KV_REST_API_TOKEN`) e os aliases genéricos `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN`, além do segredo dedicado `SOSO_RATE_LIMIT_HMAC_SECRET`.
- [x] Integrar o limitador à rota após sessão, consentimento e validação da pergunta; injetar separadamente limiter e fetch Groq; `limited` retorna 429 genérico com `Retry-After`, resultados inválidos/indisponibilidade retornam 503 genérico e não alcançam a Groq.
- [x] Testar concorrência simulada, limites, TTL, erros e respostas malformadas; testar `allowed`, `limited`, `unavailable`, falha de injeção e entradas inválidas sem consumir cota. Suíte completa após compatibilidade com as variáveis Vercel/Upstash: 153/153; `node --check` e `git diff --check` passaram; nenhuma rede externa foi chamada.
- [ ] Upstash Free provisionado e conectado ao projeto Vercel `nosso-tempo`; variáveis de ambiente REST do recurso foram adicionadas em Production e Preview e o código local aceita os nomes `UPSTASH_REDIS_REST_KV_REST_API_URL` e `UPSTASH_REDIS_REST_KV_REST_API_TOKEN`, além dos aliases genéricos. O segredo HMAC dedicado está configurado em Production; sua presença em Preview não está confirmada. O limitador falha fechado quando faltam configurações. Nenhuma chamada real a Redis ou Groq foi feita pelo agente; o uso de Groq continua condicionado ao consentimento por pergunta.
