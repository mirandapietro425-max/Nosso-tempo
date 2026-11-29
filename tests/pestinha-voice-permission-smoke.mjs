import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const companion = readFileSync(new URL('../js/companion/companion.js', import.meta.url), 'utf8');

assert.match(companion, /VOICE_PREFERENCE_KEY = 'nosso-tempo:soso-voice-opt-in:v1'/,
  'a preferência deve ter uma chave local explícita');
assert.match(companion, /window\.localStorage\?\.setItem\(VOICE_PREFERENCE_KEY, 'granted'\)/,
  'o opt-in deve ser salvo somente no navegador');
assert.ok(companion.includes("navigator.permissions.query({ name: 'microphone' })"),
  'a Permissions API deve ser apenas uma informação auxiliar');
assert.match(companion, /wakePermissionState === 'denied'/,
  'permissão negada deve ter estado visível');
assert.match(companion, /Solicitando permissão do microfone/,
  'a solicitação deve ser anunciada antes do prompt nativo');
assert.match(companion, /aria-live="polite"/, 'o estado de voz deve ser anunciado');
assert.match(companion, /aria-pressed="false"/, 'o CTA deve começar desligado');
assert.match(companion, /stream\.getTracks\(\)\.forEach\(track => track\.stop\(\)\)/,
  'as tracks devem ser liberadas após a checagem de permissão');
assert.doesNotMatch(companion, /MediaRecorder/, 'não deve haver gravação persistida');
assert.match(companion, /navigator\.mediaDevices\?\.getUserMedia/,
  'o reconhecimento deve verificar a API de microfone');
assert.match(companion, /wakePermissionState = 'unsupported'/,
  'a ausência da API de microfone deve ter estado explícito');
assert.doesNotMatch(companion, /fetch\([^)]*microphone|sendBeacon\([^)]*audio/i,
  'áudio não deve ser enviado por este módulo');
assert.match(companion, /hasSavedVoiceOptIn\(\) && !wakeListeningEnabled.*restoreSavedVoiceOnGesture/,
  'a restauração só pode ser tentada após abrir o widget por gesto');
assert.match(companion, /stopWakeListening\(\{ forgetPreference: true \}\)/,
  'desligar explicitamente deve remover o opt-in local');

console.log('OK — CTA, permissão, estados acessíveis e opt-in local de voz verificados.');
