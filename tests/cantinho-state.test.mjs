import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_NOTE_LENGTH,
  createCantinhoState,
  deserializeCantinhoState,
  loadCantinhoState,
  normalizeCantinhoNote,
  saveCantinhoState,
  transitionCantinho,
} from '../js/cantinho-state.js';

function storage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    data,
  };
}

test('lampião percorre apagado, aceso e suave; ação desconhecida não muda o estado', () => {
  let state = createCantinhoState();
  state = transitionCantinho(state, 'alternar-lampiao');
  assert.equal(state.lampiao, 'aceso');
  state = transitionCantinho(state, 'alternar-lampiao');
  assert.equal(state.lampiao, 'suave');
  state = transitionCantinho(state, 'alternar-lampiao');
  assert.equal(state.lampiao, 'apagado');
  assert.deepEqual(transitionCantinho(state, 'não-existe'), state);
});

test('persistência inválida, versão desconhecida ou storage indisponível voltam ao padrão', () => {
  assert.equal(deserializeCantinhoState('{quebrado').lampiao, 'apagado');
  assert.equal(deserializeCantinhoState(JSON.stringify({ versao: 99, lampiao: 'aceso' })).lampiao, 'apagado');
  const unavailable = { getItem() { throw new Error('blocked'); } };
  assert.deepEqual(loadCantinhoState(unavailable), createCantinhoState());
  assert.equal(saveCantinhoState({ setItem() { throw new Error('blocked'); } }, createCantinhoState()), false);
});

test('recado é trimado, limitado e permanece texto literal', () => {
  const literal = '  <script>alert(1)</script>  ';
  assert.equal(normalizeCantinhoNote(literal), '<script>alert(1)</script>');
  assert.equal(normalizeCantinhoNote('x'.repeat(MAX_NOTE_LENGTH + 20)).length, MAX_NOTE_LENGTH);
  const state = transitionCantinho(createCantinhoState(), { type: 'definir-recado', value: literal });
  assert.equal(state.recado, '<script>alert(1)</script>');
  assert.equal(transitionCantinho(state, 'apagar-recado').recado, '');
});

test('estado salvo pode ser lido sem preservar campos extras', () => {
  const store = storage();
  const state = createCantinhoState({ lampiao: 'suave', recado: '  noite calma  ', extra: '<b>' });
  assert.equal(saveCantinhoState(store, state), true);
  assert.deepEqual(loadCantinhoState(store), createCantinhoState({ lampiao: 'suave', recado: 'noite calma' }));
});
