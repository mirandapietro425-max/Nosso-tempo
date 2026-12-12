# Continuidade Nosso Tempo / Soso-Pestinha — 29 nov 2026

## Estado do repositório

Em 29 nov 2026, o repositório estava limpo em `main`, no commit `f1cd97e` (`feat: melhora estudo voz e cuidados da Soso`), e foi criada a branch local `research/pestinha-datasets-2026-11-29`. O sandbox reiniciou antes de qualquer commit ou push e removeu o clone e a branch locais. Em 12 dez 2026, a branch foi reconstruída em `/home/ubuntu/Nosso-tempo-clone` a partir do `origin/main` atual, commit `17d8dc1` (`feat: melhora estudo mobile e fallback de voz`). Apenas este checkpoint documental foi reaplicado; nenhum código, CSS, teste ou comportamento do site foi alterado. Não houve push. A página do Cinema em Dupla e as animações/voo de jetpack ainda precisam de trabalho futuro, depois de analisar propostas e testes existentes.

## Pesquisa e candidatos verificados nas páginas oficiais

Sete verificações individuais terminaram antes de a pesquisa ser interrompida. O resultado abaixo é um resumo conservador; consulte os links oficiais para o escopo e os avisos específicos. Não baixamos nem incorporamos datasets, não treinamos ou ajustamos modelo algum e não testamos código.

- **Wikidata — dados estruturados**: a licença declarada para dados estruturados nos namespaces principal, Property, Lexeme e EntitySchema é CC0 1.0, permitindo reutilização, adaptação e redistribuição sem atribuição obrigatória. Outros namespaces de texto são CC BY-SA 4.0; mídia referenciada tem licenças próprias. É um candidato para dados estruturados, não para assumir que toda prosa ou mídia é CC0. [Página de licenciamento](https://www.wikidata.org/wiki/Wikidata:Licensing) · [Downloads](https://www.wikidata.org/wiki/Wikidata:Database_download) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
- **Mozilla Common Voice, Portuguese 27.0**: a ficha do corpus declara CC0 1.0 e o propósito inclui treino/avaliação de ASR. A página também restringe re-hospedagem/redistribuição do pacote; CC0 não deve ser interpretada como autorização para identificar participantes, clonar vozes ou ignorar privacidade. [Ficha pt-BR](https://mozilladatacollective.com/datasets/cmu5wui2w00e8nq07idithpm6) · [Termos](https://commonvoice.mozilla.org/terms) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/legalcode.en)
- **Universal Dependencies Portuguese-Bosque**: o repositório declara CC BY-SA 4.0. É um treebank anotado útil para experimentar um tagger linguístico supervisionado, não um dataset de intenções conversacionais. Atribuição e ShareAlike aplicam-se ao material coberto; a situação jurídica dos pesos resultantes não é resolvida pelo dataset. [Repositório e licença](https://github.com/UniversalDependencies/UD_Portuguese-Bosque) · [Dados e tags](https://universaldependencies.org/treebanks/pt_bosque/index.html)
- **Tatoeba**: o corpus de texto baixável declara CC BY 2.0 France como licença padrão e informa um subconjunto CC0; a licença pode variar por sentença. Áudio tem condições próprias. A licença permite adaptação nos termos aplicáveis, mas as páginas consultadas não concedem autorização específica e universal para treino de modelos. [Downloads](https://tatoeba.org/en/downloads) · [Termos](https://tatoeba.org/en/terms_of_use) · [Uso do corpus](https://en.wiki.tatoeba.org/articles/show/using-the-tatoeba-corpus)
- **Dumps da Wikipédia em português**: texto sob GFDL e CC BY-SA 4.0 conforme avisos e formato aplicáveis; exportações atuais indicam CC BY-SA 4.0. Atribuição e ShareAlike são requisitos importantes. A licença permite reutilização sob suas condições, mas não é uma declaração específica sobre treinamento de IA nem sobre o status dos pesos. Imagens e mídia devem ser avaliadas separadamente. [Dumps ptwiki](https://dumps.wikimedia.org/ptwiki/latest/) · [orientação de dumps](https://meta.wikimedia.org/wiki/Data_dumps) · [reutilização de conteúdo](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use)
- **OpenStax**: a regra geral atual identificada é CC BY-NC-SA 4.0, com avisos e exceções que devem ser verificados por livro/edição e para itens de terceiros. O uso é não comercial e exige atribuição e ShareAlike; a documentação de IA orienta obter permissão e certos títulos vedam treinamento/ingestão sem consentimento escrito. Não tratar o acervo como corpus geral liberado para treino. [Licenciamento](https://help.openstax.org/s/article/Licensing-information-of-OpenStax-textbooks) · [IA e conteúdo OpenStax](https://help.openstax.org/s/article/Using-OpenStax-Content-with-AI-Tools)
- **Project Gutenberg**: não há licença universal de treino aplicável a todo o catálogo. A situação varia por obra e jurisdição; o portal declara análise segundo a lei dos EUA. É obrigatório ler o aviso/licença incorporado a cada eBook e não inferir que “public domain in the USA” também significa domínio público no Brasil. [Termos de uso](https://www.gutenberg.org/policy/terms_of_use.html) · [Licença](https://www.gutenberg.org/policy/license.html) · [Busca em português](https://www.gutenberg.org/ebooks/search/?query=l.pt)

A verificação de **OER Commons** foi cancelada junto com o workflow, antes de haver resultado. Não foi validada como fonte ou licença.

## Respostas de outras IAs

- **Qwen Coder** respondeu com leads como SID, GoEmotions PT-BR, ToLD-Br e FineWiki. Esses rótulos/licenças são pistas de modelo até checagem direta. Conversa: [Qwen Coder](https://coder.qwen.ai/c/a32b1d94-a755-434e-92aa-9ce88420b7ab).
- **ChatGPT** respondeu com Common Voice, SID, Dom Casmurro no Wikisource, artigos SciELO CC BY 4.0, Wikilivros e portais mistos como EduCAPES/MEC Livros. A resposta traz alertas úteis, mas algumas afirmações requerem validação por obra e edição. Conversa: [ChatGPT](https://chatgpt.com/c/6b0c3f5a-be3c-83e9-9d26-9d7e933feac3).
- **Claude** recomendou separar dados privados de conhecimento público, classificador/ASR de RAG e preservar metadados por item. Fontes citadas incluem OpenStax, LibreTexts, OER Commons, eduCAPES, Wikimedia e Portal Domínio Público. Conversa: [Claude](https://claude.ai/chat/26ee9a4c-e25f-4c35-b3fc-292bcdfad47e).
- **v0** recebeu dois pedidos: proposta visual para `#sec-dueto` e pesquisa de datasets/licenças. Na última observação, a segunda mensagem ainda estava em “Sending…” e não havia resposta final. Não reenviar sem verificar para evitar duplicata. [Conversa v0](https://v0.app/mirandapietro425-maxs-projects/chat/design-para-secao-cinema-em-dupla-raA6M6RuoTo).
- **Kimi Code** exigiu login e não recebeu prompt. **Krea** não foi consultado.
- **SuperNinja**: não foi enviado prompt de pesquisa. A seleção do modo Research-Deep consumiu 4 créditos (saldo foi de 286 para 282) antes do envio; não gastar mais sem autorização explícita. **Emergent** não foi usado por haver confirmação pendente sobre consumo de créditos/projeto.

## Limites técnicos e privacidade

A Soso atual usa classificadores locais, uma rede LIF que adapta pesos por feedback e recuperação; isso não equivale a treinamento de um modelo de linguagem. O classificador comportamental usa exemplos autorais locais; SID pode servir como baseline externo para classificação de intenção, mas deve ser comparado a exemplos representativos e licenciados. Common Voice é um experimento distinto de ASR. Textos longos são mais apropriados a um índice RAG, e RAG não é treino de pesos.

Não enviar nem usar memórias, conversas, fotos ou histórias privadas do casal como dados de pesquisa, treino ou teste externo. Um experimento offline deve usar somente arquivos locais autorizados e desabilitar a consulta externa opcional à Wikimedia. Antes de qualquer ingestão, verificar a licença da versão exata, avisos de terceiros, atribuição, restrições NC/SA, jurisdição e condições de redistribuição.

## Prompt copiável para a próxima IA

```text
Você vai assumir a coordenação da continuação do projeto Nosso Tempo e atuar como administradora das IAs disponíveis, usando-as como consultoras — não como autoridades finais nem como agentes autorizados a alterar ou publicar o repositório.

CONTEXTO
- Repositório: https://github.com/mirandapietro425-max/Nosso-tempo
- Pasta de trabalho reconstruída nesta sessão: /home/ubuntu/Nosso-tempo-clone. Em outro ambiente, confirme o caminho do clone antes de usar.
- Branch de continuidade reconstruída localmente: research/pestinha-datasets-2026-11-29, baseada no origin/main atual em 17d8dc1. O checkpoint está em docs/research/continuidade-pestinha-2026-11-29.md.
- Projeto em JavaScript, HTML e CSS vanilla. Trabalho desejado: melhorar Cinema em Dupla (#sec-dueto) e Soso/Pestinha, suas animações e o voo do jetpack.
- Estado ao assumir: nenhuma alteração de código foi feita nesta retomada; somente o checkpoint documental foi salvo em um commit local. Nada foi enviado ao remoto. A pesquisa de fontes foi interrompida anteriormente a pedido do usuário. Verifique Git e branch antes de qualquer ação.

OBJETIVOS
1. Primeiro conclua e documente a pesquisa de datasets/fontes gratuitas, exigindo autorização compatível com a finalidade local. Separe treino de classificador rotulado, ASR e RAG/consulta. Uma licença que autoriza leitura ou download gratuito, por si só, não basta para treino, adaptação ou redistribuição.
2. Depois, peça contribuições por escrito às IAs disponíveis (por exemplo, Qwen Coder, Claude, ChatGPT e v0) para revisão de código e propostas. Envie contexto mínimo necessário; peça sugestões ou patches para revisão, nunca publicação automática. O usuário enfatizou também que v0 deve pesquisar fontes/datasets e licenças.
3. Só então inspecione o repositório e proponha melhorias pequenas e testáveis para Cinema em Dupla e Soso/jetpack. Preserve comportamento, avisos e privacidade. Revise testes relevantes antes de qualquer mudança.

REGRAS DE LICENÇA E PRIVACIDADE
- Confirme licenças nas páginas oficiais da versão/obra exata; registre URL, versão, licença, direitos de treino/redistribuição, atribuição, idioma, método de obtenção e incertezas.
- Não invente licenças. Separe “não confirmado” de “permitido”. Confira termos de datasets hospedados em agregadores e direitos de componentes de terceiros.
- Nunca envie ou use memórias, conversas, fotos ou histórias privadas do casal como dados externos de pesquisa, treino ou teste.
- Não diga que houve treinamento real se só houve busca de fontes, mudanças em classificador, regras ou RAG. O estado atual conhecido: Soso usa classificadores locais e uma rede LIF; isso não é um LLM treinado.
- Para um experimento offline, indexe somente fontes autorizadas baixadas localmente e desabilite a consulta opcional à API pública da Wikimedia.

LIMITES DE AÇÃO
- Não fazer push, deploy, publicação ou conexão automática ao GitHub. Apresente diff e resultados dos testes primeiro.
- Mantenha o trabalho na branch acima; não altere main. Antes de commit, mostre/valide o diff e rode testes aplicáveis. Não envie nada ao remoto sem pedido explícito.
- Não use Emergent enquanto a autorização pendente sobre projeto/créditos não for esclarecida.
- Não consuma mais créditos do SuperNinja sem autorização explícita: a última ativação de Research-Deep reduziu o saldo de 286 para 282 antes de qualquer prompt.
- Kimi Code estava bloqueado por login; não tente contornar autenticação. v0 ainda estava em “Sending…” para a solicitação de pesquisa; verifique a conversa existente antes de reenviar. Não duplique mensagens em nenhuma IA.
- Não afirmar que as respostas de outras IAs são prova de licença ou que o repositório foi testado quando não foi.

PONTOS DO CÓDIGO PARA REVISAR QUANDO A PESQUISA TERMINAR
- Jetpack: js/companion/jetpack-motion.js, css/companion.css, js/companion/companion.js e tests/soso-jetpack-motion.mjs. Movimento condicionado a atividade real e preferência por movimento reduzido; não simular voo sem respeitar os testes.
- Cinema em Dupla: index.html, css/study-hub.css, js/watchparty.js, js/watchparty-remote.js, api/watchparty.js e tests/watchparty-confirmation.mjs. Preservar confirmação explícita, privacidade e avisos. Não reintroduzir catálogo/watchlist nem prometer transmissão/chamadas; manter o fluxo de links YouTube selecionados pelo usuário e limitações de câmera/microfone.
- Documentação de aprendizagem: docs/PESTINHA-APRENDIZADO.md.

FORMA DE TRABALHO
- Responda em português brasileiro. Abra cada retomada com uma frase breve sobre o que vai fazer.
- Faça um plano curto, depois pesquise fontes primárias. Ao pedir contribuições, dê a cada IA um prompt delimitado, peça resposta textual e não autorize edição/publicação automática.
- Relate quais IAs responderam, links de conversa, créditos consumidos, arquivos alterados e testes executados. Se a ferramenta estiver bloqueada ou a resposta não aparecer, registre como pendente; não finja sucesso.
- Ao final, entregue uma síntese concisa das fontes verificadas, o diff/testes e o estado exato do Git. Pergunte ao usuário antes de ações externas ou custos que não estejam autorizados.
```
