import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const companion = readFileSync(new URL('../js/companion/companion.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/companion.css', import.meta.url), 'utf8');

assert.match(companion, /function voiceRecognitionConstructor\(\)[\s\S]*SpeechRecognition[\s\S]*webkitSpeechRecognition/,
  'A detecção deve cobrir os nomes padrão e prefixado da API.');
assert.match(companion, /if \(!window\.isSecureContext\)[\s\S]*HTTPS/,
  'A captura manual deve explicar que reconhecimento requer contexto seguro.');
assert.match(companion, /function describeVoiceError\(error\)/,
  'Erros de captura devem ser traduzidos em instruções compreensíveis.');
for (const code of ['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'no-speech', 'language-not-supported']) {
  assert.ok(companion.includes(`'${code}'`) || companion.includes(`${code}:`), `Deve existir orientação específica para ${code}.`);
}
assert.match(companion, /function setVoiceStatus\(message = ''\)/);
assert.match(companion, /id="nt-companion-voice-status" role="status" aria-live="polite"/,
  'O feedback de voz deve ser anunciado de forma acessível.');
assert.match(companion, /id="nt-companion-input"[\s\S]*id="nt-companion-mic"[\s\S]*type="submit"/,
  'Campo de digitação e envio devem continuar disponíveis no composer.');
assert.match(companion, /if \(!voiceRecognitionConstructor\(\)\)[\s\S]*mic\.hidden = true[\s\S]*Digite sua mensagem/,
  'Sem Web Speech API, ocultar o controle inútil e informar que digitação continua disponível.');
assert.match(companion, /catch \(error\) \{[\s\S]*describeVoiceError/,
  'Falha síncrona de start deve produzir feedback em vez de ser silenciosa.');
assert.match(companion, /new AbortController\(\)[\s\S]*setTimeout\(\(\) => controller\.abort\(\), 2500\)/,
  'Leituras remotas não devem impedir indefinidamente que o widget seja criado.');
assert.match(companion, /catch \(error\) \{[\s\S]*usando armazenamento local/,
  'Falha/timeout remoto deve manter o fallback local existente.');
assert.match(css, /\.nt-companion-voice-status[^{]*\{[^}]*line-height/,
  'O status deve ter estilo próprio e legível no layout responsivo.');

console.log('OK — suporte, HTTPS, erros e fallback de digitação da voz móvel verificados.');
