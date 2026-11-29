# Avaliação holdout do classificador local — 2026-11-29

## Escopo

Esta é uma medição independente do corpus de treino embutido em `js/companion/behavior-model.js`. As 24 frases abaixo não foram adicionadas ao modelo nem aos testes de comportamento. Não foram enviados dados privados para nenhuma IA externa.

## Conjunto e critério

Foram avaliadas 20 frases rotuladas entre as 10 intenções suportadas e 4 entradas fora do domínio rotuladas como `unknown`. O critério é a saída de `classifyBehavior(input).label`, sem alterar limiares ou aplicar pós-processamento.

Frases avaliadas: `Oi, cheguei agora`; `Como você está hoje?`; `Agradeço de coração`; `Valeu por tudo`; `Fiquei sem entender`; `Pode esclarecer isso?`; `Deu errado aqui`; `Ainda não resolveu`; `Você foi certeira`; `Adorei o resultado`; `Estou para baixo hoje`; `Hoje foi difícil para mim`; `Foi um erro meu`; `Peço perdão`; `Traz um exemplo concreto`; `Consegue ilustrar isso?`; `Simplifica essa explicação`; `Pode falar de forma fácil?`; `Detalha um pouco mais`; `Quero compreender melhor`; `qual a capital do brasil`; `me indique um restaurante`; `reserve um voo`; `quanto custa isso`.

## Resultado baseline

Comando executado no repositório:

```bash
node --input-type=module <<'NODE'
import { classifyBehavior } from './js/companion/behavior-model.js';
import { evaluateBehaviorClassifier } from './js/companion/behavior-metrics.js';
// dataset holdout de 24 casos, conforme descrito acima
console.log(evaluateBehaviorClassifier(cases, classifyBehavior));
NODE
```

Resultado observado:

- total: 24
- accuracy: 0.4583333333
- macro-F1: 0.3982683983
- coverage: 0.2916666667
- abstention rate: 0.7083333333

O baseline revela alta abstenção e generalização fraca em frases novas. Isso é uma limitação mensurada, não uma alegação de treinamento externo. Nenhuma alteração foi feita no corpus, nos limiares ou na arquitetura durante esta medição. Uma melhoria posterior só deve ser aceita após repetir exatamente este holdout e comparar antes/depois, além de manter o conjunto fora do treino.
