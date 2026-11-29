# Prompt para outra IA continuar o trabalho do Nosso Tempo / Soso

Você é a próxima IA responsável por continuar e concluir a reforma real do site privado **Nosso Tempo / Soso**.

## Repositório e publicação

- Repositório local: `/home/ubuntu/Nosso-tempo-handoff`
- Branch de trabalho: `soso-painel-mobile-2026-11-29`
- A branch de trabalho já foi publicada explicitamente em `origin/main`.
- Último commit publicado: `173a5f0`.
- Endereço principal verificado por HTTP 200: `https://nosso-tempo-one.vercel.app/`
- Não faça push, merge ou deploy adicional sem autorização explícita da usuária para essa nova rodada.
- Nunca diga que houve deploy READY sem evidência específica do Vercel.

## Regra principal

Não pare em recomendações. Inspecione o código real, implemente blocos pequenos, execute testes e publique somente quando autorizado. Não invente respostas de GPT, Claude, Ninja, Qwen, Green Coder, Replit ou Perplexity. Se uma IA estiver bloqueada, registre o bloqueio honestamente.

## O que já está implementado e testado

1. Painel mobile da Soso com textarea multilinha, Enter/Shift+Enter, proteção IME, foco, `inert`, `aria-live`, visualViewport e safe areas.
2. Avatar interativo da Soso com estados reais.
3. Avatares cuidáveis de Emilly e Pietro com ações reversíveis, persistência local, cooldowns e acessibilidade.
4. Gatinhos interativos com estados `curioso`, `brincando`, `dormindo`, `fome` e `piano`, persistência separada e `aria-pressed`.
5. Camada visual compartilhada em `js/companion/motion-state.js`, com fallback estático e `prefers-reduced-motion`.
6. Cinema em Dupla com prévia real, confirmação explícita, YouTube, arquivos locais, modo `local-only`, revogação de object URLs e estados confirmados.
7. Caixa particular local do Cinema com metadados, limite de 24 itens, estados `prepared`, `sent`, `received`, `saved`, `viewed` e `error`; blobs locais não são persistidos automaticamente.
8. Identidade visual Midnight Garden em `css/visual-refresh.css`.
9. Arte original `assets/soso-avatar-soft.png` integrada ao avatar da Soso.
10. Arte original `assets/interactive-kitten-resting.png` integrada aos gatinhos.
11. Arte original `assets/cinema-inbox-placeholder.webp` integrada como fallback de miniatura.
12. Arte original `assets/cantinho-midnight-garden.png` integrada ao Cantinho.
13. Arte original `assets/cinema-library-card.png` integrada como cabeçalho visual da Caixa particular do Cinema.
14. Cantinho local com Lampião em estados `apagado`, `aceso` e `suave`, recado local de até 140 caracteres, armazenamento versionado, `aria-live`, botão de apagar e `prefers-reduced-motion`.
15. A Soso recebe estados confirmados do Cinema através de `watchparty:video-state` e responde localmente, distinguindo envio confirmado de recebimento remoto. O código está em `js/companion/cinema-notice.js`.
16. O Cantinho está disponível na navegação e no roteador local da Soso como `sec-cantinho`.
17. O classificador local continua Bayesiano/autoral em PT-BR. Ele não foi treinado por GPT, Claude ou outra IA.

## Evidências atuais

- Suíte completa mais recente antes deste prompt: **108/108 testes aprovados**.
- `node --check` nos módulos tocados: aprovado.
- `git diff --check`: aprovado.
- Validação autenticada em aparelho físico continua pendente.
- A principal respondeu HTTP 200 após os pushes.

## Pendências importantes

1. Auditar todos os pedidos presentes nos históricos GPT e comparar pedido → evidência → pendência. Leia `docs/gpt-request-audit-2026-11-29.md` e `docs/ai-consultation-2026-11-29.md` antes de planejar.
2. Evoluir o Cantinho para uma pequena composição visual/interativa com Soso, avatares e gatinhos, mas sem criar uma segunda máquina de estados. Reutilize os estados existentes e mantenha ações locais, reversíveis e acessíveis.
3. Adicionar atalhos/ações do Cantinho somente se houver uso concreto, sem painel administrativo artificial.
4. Continuar a biblioteca local do Cinema com estados claros e comandos úteis como “mostrar vídeos recebidos”, “assistir depois” e “abrir o último vídeo”, sempre distinguindo `local-only` de remoto.
5. Validar a confirmação posterior da Soso em todos os estados sem alegar que `sent` significa `received`.
6. Melhorar a utilidade da Soso local com regras, sugestões e navegação, sem alegar treinamento neural externo.
7. Qualquer mudança no classificador exige repetir exatamente o mesmo holdout de `docs/behavior-holdout-2026-11-29.md`, comparar accuracy, Macro-F1, coverage e abstenção antes/depois e não colocar frases do holdout no corpus.
8. Fazer validação visual em larguras 360, 390 e 768 px, além de teclado, foco, zoom, movimento reduzido e safe areas. Não afirmar aparelho físico ou sessão autenticada sem evidência.
9. Usar as artes existentes somente em pontos com função real, `alt`, dimensões, fallback e custo aceitável no mobile.
10. Consultar GPT, Claude, Ninja, Qwen/Green Coder, Replit Agent e Perplexity pelo My Browser quando disponível. Enviar apenas contexto técnico sanitizado, sem fotos, memórias, mensagens, áudio, cookies, tokens ou credenciais. Registrar URL, pergunta resumida, resposta real e bloqueios.

## Processo obrigatório para cada bloco

1. Ler os arquivos e testes reais relacionados.
2. Escolher um único bloco pequeno e explicar internamente seu contrato.
3. Implementar módulo puro antes da UI quando houver estado.
4. Adicionar testes Node determinísticos sem rede.
5. Preservar teclado, foco, labels, `aria-live`, contraste, mobile e `prefers-reduced-motion`.
6. Rodar testes focais, suíte completa, `node --check` e `git diff --check`.
7. Revisar `git diff`, `git status` e atualizar `TODO.md`.
8. Só publicar na principal depois de autorização explícita; informar commit e evidência HTTP/Vercel sem exagerar.

## Restrições de privacidade e honestidade

- Não enviar dados privados do casal a IAs externas.
- Não remover fotos, memórias, convites, voz, piano, estudos, Soso, avatares ou gatinhos existentes.
- Não simular sincronização remota.
- Não tratar arquivo local como recebido pela outra pessoa.
- Não declarar que uma IA treinou o classificador local.
- Não chamar uma arte de interativa se ela é apenas uma ilustração de apoio.
- Não dizer que a produção foi atualizada sem verificar o resultado real.
- Não fazer alterações grandes sem dividir em blocos revisáveis.

## Resultado esperado da próxima IA

Continue implementando, testando e publicando em blocos pequenos até que as pendências sejam resolvidas. Ao final de cada rodada, informe exatamente: arquivos alterados, testes executados, commit/publicação, bloqueios externos e o que ainda falta. Não diga que o projeto inteiro está concluído enquanto houver itens pendentes no TODO.

## Pedidos explícitos acumulados da usuária — não omitir

A usuária pediu que você continue o trabalho real até concluir o escopo, sem parar em recomendações. Ela quer que você:

- revise todos os históricos e conversas que ela teve com GPT/ChatGPT, especialmente as ideias de como o site deveria ficar e a auditoria pedido → evidência → pendência;
- use GPT/ChatGPT, Claude, Ninja, Qwen, Green Coder, Replit Agent, Perplexity, Gemini e outras IAs disponíveis, dividindo tarefas entre elas quando for possível;
- use o My Browser para as IAs autenticadas quando ele estiver disponível;
- quando pedir código a GPT ou Claude, exija código completo escrito no chat, sem downloads ou anexos;
- registre cada IA realmente usada, sua URL, o pedido sanitizado, a resposta real e qualquer bloqueio; nunca diga que uma IA foi consultada se ela travou ou não respondeu;
- não envie fotos, memórias, mensagens, áudio, transcrições, cookies, tokens, credenciais ou qualquer dado privado do casal às IAs;
- faça artes com IA para o site, inclusive usando Ninja quando disponível, e dê a cada arte um uso real antes de gerá-la;
- integrar as artes ao código quando houver um ponto concreto, com `alt`, dimensões, fallback, cache apropriado e comportamento mobile;
- considerar o estilo que GPT já sugeriu: identidade Midnight Garden, atmosfera noturna romântica, azul-marinho, índigo, lavanda, violeta e dourado suave, sem pessoas ou rostos inventados nas artes abstratas;
- não remover fotos, memórias, convites, voz, piano, estudos, gatinhos, avatares, Cinema ou qualquer recurso existente;
- melhorar a Soso, o avatar da Soso, o avatar da parceira, os avatares cuidáveis, os gatinhos, o Cantinho, o Cinema em Dupla, a Caixa local, a navegação, as animações e a identidade visual;
- criar interações com propósito, sem partículas ou loops decorativos sem função;
- manter teclado, foco, contraste, zoom, leitor de tela, mobile, safe areas, IME, `aria-live`, alvos de toque e `prefers-reduced-motion`;
- tornar comandos coloquiais de vídeo robustos, como “bote este vídeo para a Emily”, “mande este vídeo para a Emilly”, “mostre o vídeo que o Pietro mandou”, “mostrar vídeos recebidos”, “assistir depois” e “abrir o último vídeo”;
- exigir confirmação explícita antes de envio remoto e nunca tratar prévia, animação ou estado local como prova de envio/recebimento;
- distinguir sempre `prepared`, `awaiting_confirmation`, `sending`, `sent`, `received`, `saved`, `viewed`, `deferred`, `local-only` e `error`;
- não simular sincronização remota, videochamada, recebimento ou presença humana quando não houver confirmação real;
- criar o modo visual de vídeo recebido com remetente, título, prévia, entrar, recusar e ver depois, mantendo estados funcionais separados da camada visual;
- manter a Caixa local limitada, controlável e honesta, sem persistir blobs automaticamente e sem enviar arquivos locais sem autorização explícita;
- evoluir o Cantinho para um pequeno mundo interativo de Soso, Emily/Emilly e gatinhos usando os estados existentes, sem criar uma segunda arquitetura paralela;
- manter ações dos cuidados lúdicas, reversíveis e sem punição ou culpa por ausência;
- melhorar a utilidade local da Soso com regras, comandos, sugestões, navegação, memória e feedback sem dizer que ela foi treinada por GPT, Claude ou outra IA;
- se alterar corpus, exemplos, pesos ou limiares do classificador, repetir o mesmo holdout separado, comparar antes/depois com accuracy, Macro-F1, coverage, abstenção e falsos aceites, e só aceitar a alteração se a evidência justificar;
- não chamar o classificador Bayesiano/autoral de modelo neural treinado externamente;
- continuar em blocos pequenos, cada um implementado, testado e revisado antes do próximo;
- fazer commit, push para `main` ou publicação somente quando houver autorização explícita da usuária; quando ela autorizar, publicar o estado real, informar o commit e verificar HTTP/Vercel;
- nunca afirmar que tudo acabou enquanto ainda houver pendências, validação física, sessão autenticada ou consulta externa não concluída;
- continuar trabalhando depois de cada bloco autorizado, em vez de encerrar apenas com uma lista de recomendações.

A frase operacional é: **continue o trabalho real, consulte as IAs quando acessíveis, faça e integre artes com propósito, implemente as ideias no repositório, teste cada bloco, publique somente quando autorizado e mantenha honestidade total sobre o que foi ou não concluído.**
