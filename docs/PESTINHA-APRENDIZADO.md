# Pestinha — aprendizado local e ações do site

## Fonte de referência

O projeto consultou **SID — Synthetic Intent Dataset**, de Luigicfilho, disponível no Hugging Face: https://huggingface.co/datasets/luigicfilho/sid

O SID informa licença MIT, 101 classes de intenção, cinco idiomas (incluindo português) e 170.511 linhas no conjunto de treino, além de conjuntos separados de validação e teste. O próprio cartão explica que os exemplos são sintéticos e aumentados com erros de digitação e variações gramaticais. É voltado principalmente à classificação de intenção em atendimento, não à geração livre de respostas.

**Importante sobre o que foi treinado aqui:** o Nosso Tempo não incorporou nem afirma ter treinado um modelo com as 170 mil linhas do SID. A fonte foi usada como referência para a taxonomia de intenções e para a ideia de classificar mensagens com tolerância a variações. O classificador embarcado é um pequeno modelo Naive Bayes treinado localmente, durante a inicialização, com 55 frases de bootstrap escritas para o contexto do Pestinha em português brasileiro, distribuídas em 10 classes. Não copiamos frases do corpus. O código e as frases próprias do projeto ficam em `js/companion/behavior-model.js`.

O classificador não é um LLM e não cria conhecimento factual. Ele reconhece sinais aproximados de saudação, agradecimento, confusão, frustração, elogio, tristeza, pedido de desculpas, exemplo, simplificação e aprofundamento. A resposta factual continua vindo da base de conhecimento, da memória individual ou das funções existentes. Se a classificação não tiver confiança suficiente, o Pestinha não a usa para escolher uma resposta comportamental.

## Modelos públicos avaliados para uma próxima etapa

Também foi avaliado o modelo **Intento-v1-edge**: https://huggingface.co/luigicfilho/intento-v1-edge

O cartão indica licença MIT, 504 mil parâmetros, 101 classes e uma arquitetura `edge_bilstm` com quantização `int4_packed`. Os arquivos disponíveis incluem pesos Safetensors, vocabulários de palavras/caracteres, rótulos e configuração. O cartão declara que o modelo foi treinado no SID e apresenta 93,91% de acurácia, mas identifica a métrica como autodeclarada. O repositório não informa um provedor de inferência hospedado nem traz, na lista de arquivos publicada, um runtime pronto para JavaScript/browser. Por isso, **não copiamos pesos nem alegamos executar esse modelo**. Integrá-lo exigiria implementar e validar o runtime/tokenizador e comparar resultados reais em português antes de substituir o classificador simples.

Também foi consultado o dataset **Brazilian Customer Service Conversations**: https://huggingface.co/datasets/RichardSakaguchiMS/brazilian-customer-service-conversations. Ele informa licença Apache-2.0, idioma português e 755 conversas com metadados de intenção, sentimento e setor. A página sinaliza exemplos gerados sinteticamente. Como o domínio é atendimento ao cliente, seus sentimentos e intenções não representam perfeitamente conversas pessoais; ele fica como candidato para uma futura avaliação de sinais de sentimento, não como memória ou fonte de fatos sobre Pietro e Emily.

## Entendimento de perguntas e mural de estudos

O módulo `js/companion/study-intent.js` contém um classificador Naive Bayes local, treinado ao inicializar com pouco mais de 100 exemplos autorais em português brasileiro e oito categorias: explicação, resumo, exemplo, diagrama, comparação, pesquisa, pergunta factual e conversa não relacionada a estudo. Padrões explícitos para pedidos comuns têm prioridade; o classificador estatístico cobre variações e pode abster-se quando a confiança é baixa.

Quando a intenção é estudar e a base de conhecimento reconhece um tópico, `getStudyMaterial` monta um objeto estruturado. O painel usa DOM e `textContent` para apresentar título, explicação, exemplo, detalhes e diagrama. O conteúdo nunca é tratado como HTML executável. Há esquemas específicos e revisados para fotossíntese, ciclo da água, cadeia alimentar, algoritmo, mitose, meiose, isomeria de função e indução eletromagnética. Para outros conceitos reconhecidos, o painel cria um mapa simples em blocos de conceito, ideia central e aplicação, sem apresentar esses blocos como uma sequência causal.

Cada material pode receber as reações “Ajudou” ou “Não entendi”. O feedback é vinculado aos sinais da pergunta original e ajusta os pesos da rede LIF e os tópicos locais. “Não entendi” também tenta explicar novamente: prioriza um exemplo, depois os detalhes disponíveis e, se não houver nenhum dos dois, divide a resposta em partes menores e pergunta qual ponto ficou confuso. O botão de pesquisa abre uma consulta independente no Google.

Os materiais ficam em `state.studyBoards`, separados de memórias pessoais, limitados aos 40 mais recentes e incluídos no backup do Pestinha. O armazenamento continua sendo local/remoto conforme a configuração privada existente e usa o mesmo perfil autenticado do usuário.

## Perguntas sem cobertura local

Se o Pestinha reconhecer um pedido de estudo, mas não encontrar resposta confiável na base instalada, ele informa essa limitação e pode preparar uma consulta no Google. O link abre os resultados no site do Google; o Pestinha **não lê nem resume automaticamente a página de resultados** nesta versão. Para isso seria necessário um mecanismo de recuperação programático e uma fonte de conteúdo com acesso permitido.

## Proteção da memória

- As correções explícitas continuam vinculadas ao perfil de quem perguntou.
- As frases do bootstrap são gerais e não incluem histórias, fotos, conversas ou lembranças de Pietro e Emily.
- A base pública de referência não é misturada ao caderno pessoal.
- O classificador funciona localmente no navegador e não envia mensagens para um serviço de IA.

## Novas ações permitidas no Nosso Tempo

O roteador em `js/companion/site-actions.js` usa uma lista fechada de destinos do HTML. Ele não executa JavaScript arbitrário e não aceita URLs arbitrárias.

Comandos reconhecidos nesta etapa:

- Navegar para Cartinha, Fotos, Galeria, Música, Memórias/Museu, Casinha, Filmes, Cinema, Fantasia, Calendário, Humor, Sonhos, Encontros, Mural/Recados, Localização, Biblioteca, Jogos/Arcade, Álbum de Memórias e Backup.
- Abrir as abas internas do Pestinha: conversa, caderno de memórias e painel do cérebro.
- Abrir diretamente Séries, Filmes, Romance, Doramas e Animação no Cinema.
- Abrir as abas Nossa Casa, Pet e Quiz dentro da Casinha.
- Interagir com o próprio bichinho: carinho, brincar e descansar.
- Guardar a mensagem anterior escrita pelo usuário no caderno, somente quando a pessoa pedir explicitamente. O comando não guarda automaticamente toda a conversa.

Ações destrutivas, exclusão de lembranças, envio de fotos e mudanças nas configurações privadas não foram habilitadas por voz nesta etapa. Música e convites de vídeo continuam usando os fluxos especializados já existentes.

## Pesquisa no Google

O Pestinha reconhece pedidos explícitos como “pesquisa no Google sobre a aurora boreal” e “procura sobre a história da fotografia no Google”. Ele prepara um link para `https://www.google.com/search?q=...`, codificando a consulta e abrindo os resultados em uma nova aba quando a pessoa clica no link da conversa.

Essa primeira etapa **não lê, copia nem resume os resultados**. Ela abre a pesquisa real do Google no navegador, sem chave de API, serviço intermediário ou scraping. A consulta é limitada a 200 caracteres e a URL usa domínio fixo do Google; o texto não é interpretado como HTML ou código.

Há uma limitação importante da plataforma: a Custom Search JSON API do Google está fechada a novos clientes desde 20 de janeiro de 2026. O Search Element gratuito para novos mecanismos é voltado a até 50 domínios específicos; pesquisa de toda a Web exige solicitação de acesso a uma solução separada. Por isso esta versão usa o próprio Google Search como destino, não uma API programática.

O parser não usa nem precisa de uma rede neural para pesquisar. O Google já executa indexação, recuperação e ranking; o Pestinha só precisa reconhecer a intenção e extrair a consulta. Uma rede neural de linguagem não melhoraria a qualidade da busca em si. O comando usa um parser explícito e previsível.

Pedidos que tentem localizar armas, drogas, substâncias perigosas, apostas, pornografia ou outros conteúdos impróprios são bloqueados antes de criar o link. Perguntas que apenas mencionam “Google” sem pedir uma pesquisa não acionam o comando.

## Limitações e próximos passos

- O modelo inicial tem poucos exemplos; gírias e frases ambíguas ainda podem ser classificadas incorretamente.
- Os exemplos do SID são sintéticos e orientados a atendimento. Não representam por completo uma conversa pessoal natural.
- O classificador ajuda a escolher o tipo de resposta, mas não substitui a base de conhecimento nem resolve perguntas factuais sozinho.
- As ações foram testadas por parser e destinos presentes no HTML; ainda falta validação manual no navegador e em celular.
- O trabalho permanece em branch de desenvolvimento e não deve ser publicado em Production antes dos testes manuais.

## Atribuição

Luigicfilho. (2026). *SID: Synthetic Intent Dataset* (1.0). Hugging Face. https://huggingface.co/datasets/luigicfilho/sid — licença MIT.
