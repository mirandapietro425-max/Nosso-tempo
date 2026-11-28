import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createVoiceInput, describeVoiceError, voiceRecognitionConstructor } from '../js/companion/voice-input.js';

const companion = readFileSync(new URL('../js/companion/companion.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/companion.css', import.meta.url), 'utf8');
const serviceWorker = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const moduleSource = readFileSync(new URL('../js/companion/voice-input.js', import.meta.url), 'utf8');

assert.match(companion, /import \{ createVoiceInput, voiceRecognitionConstructor \} from '\.\/voice-input\.js'/,
  'A captura manual deve vir do módulo dedicado.');
assert.match(companion, /voiceRecognitionConstructor\(window\)/,
  'A inicialização deve detectar suporte a Web Speech API.');
assert.match(moduleSource, /if \(!scope\.isSecureContext\)[\s\S]*HTTPS/,
  'A captura deve explicar que reconhecimento requer contexto seguro.');
for (const code of ['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'no-speech', 'language-not-supported']) {
  assert.ok(describeVoiceError(code).length > 25, `Deve haver uma orientação clara para ${code}.`);
}
assert.match(companion, /function setVoiceStatus\(message = ''\)/);
assert.match(companion, /id="nt-companion-voice-status" role="status" aria-live="polite"/,
  'O feedback de voz deve ser anunciado de forma acessível.');
assert.match(companion, /id="nt-companion-input"[\s\S]*id="nt-companion-mic"[\s\S]*type="submit"/,
  'Campo de digitação e envio devem continuar disponíveis no composer.');
assert.match(companion, /if \(!voiceRecognitionConstructor\(window\)\)[\s\S]*mic\.hidden = true[\s\S]*Digite sua mensagem/,
  'Sem Web Speech API, ocultar o controle inútil e informar que digitação continua disponível.');
assert.match(companion, /new AbortController\(\)[\s\S]*setTimeout\(\(\) => controller\.abort\(\), 2500\)/,
  'Leituras remotas não devem impedir indefinidamente que o widget seja criado.');
assert.match(companion, /catch \(error\) \{[\s\S]*usando armazenamento local/,
  'Falha/timeout remoto deve manter o fallback local existente.');
assert.match(css, /\.nt-companion-voice-status[^{]*\{[^}]*line-height/,
  'O status deve ter estilo próprio e legível no layout responsivo.');
assert.match(serviceWorker, /CACHE_VERSION = 'v105'/);
assert.match(serviceWorker, /'\/js\/companion\/voice-input\.js'/,
  'O Service Worker precisa disponibilizar o módulo para execução offline.');

const unsupportedMessages = [];
const unsupported = createVoiceInput({ scope: { isSecureContext: true }, onStatus: message => unsupportedMessages.push(message) });
assert.equal(voiceRecognitionConstructor({}), null);
unsupported.start();
assert.match(unsupportedMessages.at(-1), /não oferece reconhecimento/);
assert.equal(unsupported.isListening(), false);

const insecureMessages = [];
class NeverStartedRecognition {}
const insecure = createVoiceInput({ scope: { isSecureContext: false, SpeechRecognition: NeverStartedRecognition }, onStatus: message => insecureMessages.push(message) });
insecure.start();
assert.match(insecureMessages.at(-1), /HTTPS/);
assert.equal(insecure.isListening(), false);

let instance;
class FakeRecognition {
  constructor() { instance = this; }
  start() { this.started = true; }
  stop() { this.stopped = true; this.onend?.(); }
}
const messages = [], stateChanges = [], transcripts = [], starts = [];
const scope = { isSecureContext: true, SpeechRecognition: FakeRecognition };
const voice = createVoiceInput({
  scope,
  onStatus: message => messages.push(message),
  onListeningChange: value => stateChanges.push(value),
  onTranscript: text => transcripts.push(text),
  onStart: () => starts.push(true),
});
voice.start();
assert.equal(instance.lang, 'pt-BR');
assert.equal(instance.interimResults, false);
assert.equal(instance.continuous, false);
instance.onstart();
assert.equal(voice.isListening(), true);
instance.onresult({ results: [[{ transcript: 'Oi, Pestinha' }]] });
assert.deepEqual(transcripts, ['Oi, Pestinha']);
assert.deepEqual(starts, [true]);
instance.onend();
assert.equal(voice.isListening(), false);
assert.match(messages.at(-1), /escuta terminou/);

voice.start();
instance.onstart();
instance.onerror({ error: 'network' });
assert.match(messages.at(-1), /rede/);
instance.onend();
assert.equal(voice.isListening(), false);

voice.start();
instance.onstart();
voice.stop();
assert.equal(instance.stopped, true);
assert.equal(voice.isListening(), false);
assert.deepEqual(stateChanges.filter(Boolean), [true, true, true]);
assert.equal(stateChanges.at(-1), false);

console.log('OK — módulo isolado de voz móvel, suporte, HTTPS, erros, callbacks, encerramento, cache offline e fallback verificados.');
