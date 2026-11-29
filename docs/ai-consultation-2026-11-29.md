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
