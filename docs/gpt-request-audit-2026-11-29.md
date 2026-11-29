# Auditoria dos pedidos encontrados nos históricos do GPT — 2026-11-29

## Escopo e limite da auditoria

Foram encontrados 11 arquivos HTML salvos em `/home/ubuntu/upload` com conversas do ChatGPT, incluindo revisões sobre aprendizado local do Soso, painel mobile, avatares, piano, estados visuais e Cinema em Dupla. A auditoria usa somente esses arquivos e o estado atual do repositório. Não presume que todo histórico da conta esteja disponível: conversas não salvas ou que não carregaram no My Browser não podem ser declaradas revisadas.

Nenhum dado privado do casal foi enviado às IAs. Os históricos usados para este cruzamento descrevem arquitetura, contratos, testes e requisitos sanitizados.

## Matriz de cobertura

| Pedido/recomendação encontrado | Evidência atual | Estado honesto |
|---|---|---|
| Melhorar foco, IME, textarea multilinha, Enter/Shift+Enter, viewport e safe areas da Soso | `js/companion/chat-input.js`, `panel-viewport.js`, `companion.js`, testes de input/viewport e TODO | Implementado e testado localmente; validação em aparelho físico continua pendente |
| Não aplicar `aria-hidden` antes de devolver foco; usar `inert` no fechamento | `companion.js` e smoke tests do painel | Implementado e testado por contrato |
| Não enviar dados privados nem alegar treinamento por GPT/Claude | Documentação e arquitetura do `behavior-model.js` | Mantido; o classificador continua local/autoral |
| Avaliar o classificador em holdout fora do corpus | `docs/behavior-holdout-2026-11-29.md` | Baseline executado: accuracy 0,4583, macro-F1 0,3983, coverage 0,2917, abstention 0,7083 |
| Melhorar generalização do classificador somente com comparação antes/depois no mesmo holdout | Nenhuma versão melhorada ainda | Pendente; não alterar corpus/limiares sem nova comparação reproduzível |
| Avatar interativo com estados reais, acessibilidade e movimento reduzido | `avatar-interaction-state.js`, `motion-state.js`, `companion.js`, testes | Implementado localmente; validação física/autenticada pendente |
| Avatares e gatinhos cuidáveis, persistência local separada, ações reversíveis | `avatar-care.js`, `cat-gallery.js`, testes | Implementado localmente; validação física/autenticada pendente |
| Estados visuais funcionais sem segunda máquina de estados | `motion-state.js`, integrações de Soso/avatar/Cinema e testes | Implementado; camada visual representa eventos funcionais |
| Identidade visual global “Midnight Garden” | `css/visual-refresh.css`, `index.html` com `visual-refresh.css?v=2`, teste de design | Primeiro bloco implementado e validado por contratos; ainda requer revisão visual no site completo |
| Cinema com prévia, confirmação explícita, origem e separação local/remota | `watchparty.js`, seleção/thumbnail/object-url, testes | Implementado e testado localmente |
| Caixa local do Cinema com preparados, enviados, recebidos, salvos, vistos, erro e `local-only` | `watchparty-library.js`, integração em `watchparty.js`, teste da biblioteca | Implementado com metadados, limite 24, exclusão e sem blobs; validação autenticada/física pendente |
| Não criar sincronização falsa para arquivos locais | `createLocalVideoDraft`, transições, biblioteca e testes | Implementado e coberto |
| Ligar confirmação posterior à conversa da Soso | TODO ainda aberto; não há integração comprovada | Pendente |
| Cantinho como composição visual interativa de Soso/Emily/gatinhos | Ideia detalhada no histórico GPT; não há seção final implementada | Pendente |
| Artes originais com uso planejado | Assets anteriores integrados: avatar, gatinho, placeholder do Cinema; duas artes novas foram geradas nesta retomada, mas ainda não integradas | Parcial; as novas artes precisam de decisão de integração e testes de asset/cache antes de serem usadas |
| Refinamentos do piano/Replit | TODO e testes existentes indicam aplicação anterior | Implementado conforme histórico disponível; não confundir com os blocos novos do GPT |
| Testes offline, acessibilidade e `prefers-reduced-motion` | Suíte de contratos e CSS/testes | Coberto localmente; não substitui Safari/Chrome mobile nem hardware físico |

## Ordem recomendada pelo GPT e comparação

1. **Midnight Garden:** iniciado e validado.
2. **Caixa local do Cinema:** implementada dentro do painel real, não como tela desconectada.
3. **Cantinho:** ainda pendente e deve reutilizar `motion-state.js`, ações locais existentes e a linguagem visual já consolidada.

## Próximo bloco autorizado pelo histórico

O próximo bloco técnico mais seguro é o **Cantinho**, começando por uma composição real dentro da área existente de avatares/gatinhos, com ações discretas, estados locais já existentes, alternativa textual e `prefers-reduced-motion`. A confirmação posterior da Soso pode ser implementada em bloco separado para não misturar estado conversacional com o Cinema.

## Bloqueios e limites

- O Ninja foi tentado pelo URL exato `https://myninja.ai/`, mas a aba não respondeu e ficou indisponível; não há recomendação do Ninja que possa ser atribuída como recebida.
- O My Browser conseguiu abrir o chat exato do GPT, mas em uma tentativa posterior a conversa ficou em carregamento; o histórico salvo foi usado para a auditoria.
- Não houve commit, push, merge ou deploy nesta auditoria.
