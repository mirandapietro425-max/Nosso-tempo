import assert from 'node:assert/strict';
import { getFreshInformationReply, requiresFreshInformation } from '../js/companion/current-info.js';

for (const question of [
  'Qual é o preço do dólar hoje?',
  'Vai chover agora?',
  'Qual é o placar ao vivo?',
  'Quem é o presidente do Brasil?',
  'Qual a versão mais recente do aplicativo?',
]) assert.equal(requiresFreshInformation(question), true, question);

for (const question of [
  'Qual é a capital do Brasil?',
  'Quantos minutos tem uma hora?',
  'Me explica como funciona a gravidade.',
  'Quanto é 2 + 2?',
]) assert.equal(requiresFreshInformation(question), false, question);

assert.match(getFreshInformationReply(), /não consulto a internet/i);
console.log('OK — perguntas voláteis ficam atrás do aviso honesto; fatos estáveis seguem locais.');
