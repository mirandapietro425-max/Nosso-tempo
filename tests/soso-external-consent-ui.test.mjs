import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../js/companion/companion.js', import.meta.url), 'utf8');

test('a pergunta externa é transitória, manual e consentida por pergunta', () => {
  assert.match(source, /const pendingExternalQuestions = new Map\(\)/);
  assert.match(source, /pendingExternalQuestions\.clear\(\)/);
  assert.match(source, /externalButton\.dataset\.action = 'ask-external-ai'/);
  assert.match(source, /requestConsent: \(\) => window\.confirm\(/);
  assert.match(source, /const result = await externalAI\.ask\(question\)/);
  assert.match(source, /canOfferExternalQuestion\(question, \{ fromVoice, studyRequest: studyIntent\.isStudyRequest \}\)/);
  assert.match(source, /Nenhum histórico, contexto, memória, nome, foto ou áudio será enviado/);
});
