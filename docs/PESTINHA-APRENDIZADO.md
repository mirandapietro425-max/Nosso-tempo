# Pestinha — aprendizado local e ações do site

## Fonte de referência

O projeto consultou **SID — Synthetic Intent Dataset**, de Luigicfilho, disponível no Hugging Face: https://huggingface.co/datasets/luigicfilho/sid

O SID informa licença MIT, 101 classes de intenção, cinco idiomas (incluindo português) e 170.511 linhas no conjunto de treino, além de conjuntos separados de validação e teste. O próprio cartão explica que os exemplos são sintéticos e aumentados com erros de digitação e variações gramaticais. É voltado principalmente à classificação de intenção em atendimento, não à geração livre de respostas.

**Importante sobre o que foi treinado aqui:** o Nosso Tempo não incorporou nem afirma ter treinado um modelo com as 170 mil linhas do SID. A fonte foi usada como referência para a taxonomia de intenções e para a ideia de classificar mensagens com tolerância a variações. O classificador embarcado é um pequeno modelo Naive Bayes treinado localmente, durante a inicialização, com 55 frases de bootstrap escritas para o contexto do Pestinha em português brasileiro, distribuídas em 10 classes. Não copiamos frases do corpus. O código e as frases próprias do projeto ficam em `js/companion/behavior-model.js`.

O classificador não é um LLM e não cria conhecimento factual. Ele reconhece sinais aproximados de saudação, agradecimento, confusão, frustração, elogio, tristeza, pedido de desculpas, exemplo, simplificação e aprofundamento. A resposta factual continua vindo da base de conhecimento, da memória individual ou das funções existentes. Se a classificação não tiver confiança suficiente, o Pestinha não a usa para escolher uma resposta comportamental.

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
- Interagir com o próprio bichinho: carinho, brincar e descansar.
- Guardar a mensagem anterior escrita pelo usuário no caderno, somente quando a pessoa pedir explicitamente. O comando não guarda automaticamente toda a conversa.

Ações destrutivas, exclusão de lembranças, envio de fotos e mudanças nas configurações privadas não foram habilitadas por voz nesta etapa. Música e convites de vídeo continuam usando os fluxos especializados já existentes.

## Limitações e próximos passos

- O modelo inicial tem poucos exemplos; gírias e frases ambíguas ainda podem ser classificadas incorretamente.
- Os exemplos do SID são sintéticos e orientados a atendimento. Não representam por completo uma conversa pessoal natural.
- O classificador ajuda a escolher o tipo de resposta, mas não substitui a base de conhecimento nem resolve perguntas factuais sozinho.
- As ações foram testadas por parser e destinos presentes no HTML; ainda falta validação manual no navegador e em celular.
- O trabalho permanece em branch de desenvolvimento e não deve ser publicado em Production antes dos testes manuais.

## Atribuição

Luigicfilho. (2026). *SID: Synthetic Intent Dataset* (1.0). Hugging Face. https://huggingface.co/datasets/luigicfilho/sid — licença MIT.
