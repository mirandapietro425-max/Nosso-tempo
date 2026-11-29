/*
 * Respostas básicas determinísticas do Pestinha.
 * Tudo roda no navegador: não envia perguntas para APIs e não substitui a
 * base de conhecimento temática. A rede neural aprende preferência; esta
 * camada preserva fatos e cálculos verificáveis.
 */

import { requiresFreshInformation } from './current-info.js';

const normalize = value => String(value || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9.,%+\-*/=\s]/g, ' ')
  .replace(/\s+/g, ' ').trim();

const FACTS = [
  [/\bcapital (?:do|de) brasil\b/, 'A capital do Brasil é Brasília, no Distrito Federal.'],
  [/\bpresidente do brasil\b/, 'A presidência é um cargo político cujo ocupante pode mudar; para saber quem ocupa o cargo hoje, é preciso consultar uma fonte atualizada.'],
  [/\bquantos dias tem uma semana\b/, 'Uma semana tem sete dias.'],
  [/\bquantos meses tem um ano\b/, 'Um ano civil tem doze meses.'],
  [/\bquantos dias tem um ano\b/, 'Um ano comum tem 365 dias; um ano bissexto tem 366.'],
  [/\bquantos minutos tem uma hora\b/, 'Uma hora tem 60 minutos.'],
  [/\bquantos segundos tem um minuto\b/, 'Um minuto tem 60 segundos.'],
  [/\bquantos metros tem um quilometro\b/, 'Um quilômetro tem 1.000 metros.'],
  [/\bquantos centimetros tem um metro\b/, 'Um metro tem 100 centímetros.'],
  [/\bquantos gramas tem um quilograma\b/, 'Um quilograma tem 1.000 gramas.'],
  [/\bquantos planetas.*sistema solar\b/, 'O Sistema Solar tem oito planetas: Mercúrio, Vênus, Terra, Marte, Júpiter, Saturno, Urano e Netuno.'],
  [/\bmaior planeta\b/, 'Júpiter é o maior planeta do Sistema Solar.'],
  [/\bplaneta mais perto do sol\b/, 'Mercúrio é o planeta mais próximo do Sol.'],
  [/\bsatelite natural da terra\b|\bqual e a lua\b/, 'A Lua é o satélite natural da Terra e reflete a luz do Sol.'],
  [/\bformula da agua\b|\bcomposicao da agua\b/, 'A fórmula da água é H₂O: dois átomos de hidrogênio e um de oxigênio.'],
  [/\bgas que respiramos\b|\bprincipal gas do ar\b/, 'O ar é uma mistura de gases. O oxigênio é essencial para a respiração humana, mas o nitrogênio é o gás mais abundante no ar.'],
  [/\btemperatura de congelamento da agua\b/, 'Em condições de pressão atmosférica comum, a água congela a 0 °C.'],
  [/\btemperatura de fervura da agua\b/, 'Ao nível do mar, a água ferve aproximadamente a 100 °C; a temperatura muda com a pressão e a altitude.'],
  [/\bquantos estados.*brasil\b/, 'O Brasil tem 26 estados e o Distrito Federal.'],
  [/\bmaior pais do mundo\b/, 'A Rússia é o maior país do mundo em área territorial.'],
  [/\bmaior oceano\b/, 'O Oceano Pacífico é o maior oceano da Terra.'],
  [/\bcontinentes\b/, 'Uma classificação comum considera seis continentes: América, África, Europa, Ásia, Oceania e Antártida. Algumas classificações dividem a América em dois e contam sete.'],
  [/\bcoracao bombeia\b|\bfuncao do coracao\b/, 'O coração é um músculo que bombeia sangue pelo corpo, ajudando a levar oxigênio e nutrientes aos tecidos.'],
  [/\bquantos dentes.*adulto\b/, 'Uma dentição adulta completa costuma ter 32 dentes, incluindo os quatro sisos. Algumas pessoas não desenvolvem ou retiram os sisos.'],
  [/\bqual a velocidade da luz\b|\bvelocidade da luz\b/, 'No vácuo, a luz viaja a aproximadamente 299.792 quilômetros por segundo.'],
  [/\bqual a formula.*area.*circulo\b/, 'A área de um círculo é A = πr², em que r é o raio.'],
  [/\bqual a formula.*perimetro.*quadrado\b/, 'O perímetro de um quadrado é 4 vezes o comprimento do lado.'],
];

function safeArithmetic(question) {
  const q = normalize(question).replace(/,/g, '.');
  const match = q.match(/^(?:quanto e|calcule|calcula|resultado de)?\s*(-?\d+(?:\.\d+)?)\s*([+\-*/])\s*(-?\d+(?:\.\d+)?)\s*\??$/);
  if (!match) return null;
  const left = Number(match[1]);
  const right = Number(match[3]);
  const operator = match[2];
  if (!Number.isFinite(left) || !Number.isFinite(right) || (operator === '/' && right === 0)) return 'Não posso dividir por zero.';
  const result = operator === '+' ? left + right : operator === '-' ? left - right : operator === '*' ? left * right : left / right;
  if (!Number.isFinite(result) || Math.abs(result) > 1e15) return null;
  return `O resultado é ${Number(result.toFixed(10))}.`;
}

function safeConversion(question) {
  const q = normalize(question).replace(/,/g, '.');
  const match = q.match(/(?:converta|converter|quanto da|quantos sao)\s+(-?\d+(?:\.\d+)?)\s*(km|quilometros?|m|metros?|cm|centimetros?|kg|quilogramas?|g|gramas?|h|horas?|min|minutos?|s|segundos?)\s*(?:em|para)\s*(km|quilometros?|m|metros?|cm|centimetros?|kg|quilogramas?|g|gramas?|h|horas?|min|minutos?|s|segundos?)/);
  if (!match) return null;
  const value = Number(match[1]);
  const unit = match[2];
  const target = match[3];
  const groups = { km: 'length', quilometro: 'length', quilometros: 'length', m: 'length', metro: 'length', metros: 'length', cm: 'length', centimetro: 'length', centimetros: 'length', kg: 'mass', quilograma: 'mass', quilogramas: 'mass', g: 'mass', grama: 'mass', gramas: 'mass', h: 'time', hora: 'time', horas: 'time', min: 'time', minuto: 'time', minutos: 'time', s: 'time', segundo: 'time', segundos: 'time' };
  if (groups[unit] !== groups[target]) return null;
  const factors = { km: 1000, quilometro: 1000, quilometros: 1000, m: 1, metro: 1, metros: 1, cm: 0.01, centimetro: 0.01, centimetros: 0.01, kg: 1000, quilograma: 1000, quilogramas: 1000, g: 1, grama: 1, gramas: 1, h: 3600, hora: 3600, horas: 3600, min: 60, minuto: 60, minutos: 60, s: 1, segundo: 1, segundos: 1 };
  const result = value * factors[unit] / factors[target];
  return `${value} ${unit} = ${Number(result.toFixed(10))} ${target}.`;
}

export function answerBasicQuestion(question) {
  const q = normalize(question);
  if (!q) return null;
  if (requiresFreshInformation(question)) return null;
  const arithmetic = safeArithmetic(question);
  if (arithmetic) return arithmetic;
  const conversion = safeConversion(question);
  if (conversion) return conversion;
  return FACTS.find(([rule]) => rule.test(q))?.[1] || null;
}

export function getBasicAnswerStats() {
  return { facts: FACTS.length, calculators: 2, mode: 'local-deterministic' };
}
