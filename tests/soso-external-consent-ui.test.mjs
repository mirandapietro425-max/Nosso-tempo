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
  assert.match(source, /canOfferExternalQuestion\(question, \{ fromVoice: originatedFromVoice, studyRequest: studyIntent\.isStudyRequest \}\)/);
  assert.match(source, /Nenhum histórico, contexto, memória, nome, foto ou áudio será enviado/);
});

test('transcrição ASR preserva a origem até o envio e não pode ser oferecida à Groq', () => {
  assert.match(source, /voiceInputOrigin\.mark\(input\)/);
  assert.match(source, /const originatedFromVoice = Boolean\(fromVoice \|\| voiceInputOrigin\.isMarked\(input\)\)/);
  assert.match(source, /fromVoice: originatedFromVoice/);
  assert.match(source, /voiceInputOrigin\.clearIfEmpty\(chatInput\)/);
});

test('respostas externas são excluídas do histórico local e remoto persistível', () => {
  assert.match(source, /state\.messages = filterPersistableMessages\(chatMessages, MAX_SAVED_MESSAGES\)/);
  assert.match(source, /messages: filterPersistableMessages\(state\.messages, MAX_SAVED_MESSAGES\)/);
  assert.match(source, /messages: loaded\.rememberConversation \? filterPersistableMessages\(loaded\.messages, MAX_SAVED_MESSAGES\) : \[\]/);
  assert.match(source, /if \(!message\.externalProvider\) scheduleSave\(\)/);
});

test('pedido reconhecido como Estudos não é interceptado por ação genérica do site', () => {
  assert.match(source, /const siteAction = studyIntent\.isStudyRequest \? null : classifySiteAction\(question\)/);
});
