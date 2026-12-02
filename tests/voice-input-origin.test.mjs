import assert from 'node:assert/strict';
import test from 'node:test';
import { createVoiceInputOriginTracker } from '../js/companion/voice-input-origin.js';

test('mantém a origem de voz após edição e só a remove quando o campo fica vazio', () => {
  const tracker = createVoiceInputOriginTracker();
  const input = { value: 'transcrição ASR' };

  tracker.mark(input);
  assert.equal(tracker.isMarked(input), true);
  input.value = 'transcrição ASR editada';
  tracker.clearIfEmpty(input);
  assert.equal(tracker.isMarked(input), true, 'editar sem limpar o texto não transforma ASR em digitação manual');

  input.value = '';
  tracker.clearIfEmpty(input);
  assert.equal(tracker.isMarked(input), false);
  input.value = 'texto digitado depois de limpar';
  assert.equal(tracker.isMarked(input), false);

  const secondInput = { value: 'transcrição' };
  tracker.mark(secondInput);
  secondInput.value = '';
  const clearIfEmpty = tracker.clearIfEmpty;
  clearIfEmpty(secondInput);
  assert.equal(tracker.isMarked(secondInput), false, 'método extraído não depende de this');
});
