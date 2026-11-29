import assert from 'node:assert/strict';
import test from 'node:test';
import { createWatchPartyLibrary, WATCHPARTY_LIBRARY_MAX_ENTRIES } from '../js/companion/watchparty-library.js';

function fakeStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  };
}

test('caixa local conserva metadados e diferencia local-only de remoto', () => {
  let clock = 1000;
  const library = createWatchPartyLibrary({ storage: fakeStorage(), now: () => clock });
  const local = library.save({ id: 'local-1', title: 'Domingo', source: 'local', mode: 'local-only', status: 'prepared', fileName: 'domingo.mp4' });
  const remote = library.save({ id: 'remote-1', title: 'Noite', source: 'youtube', mode: 'remote', status: 'received', url: 'https://youtu.be/abc123' });
  assert.equal(local.mode, 'local-only');
  assert.equal(local.url, '');
  assert.equal(remote.mode, 'remote');
  assert.equal(remote.url, 'https://youtu.be/abc123');
  assert.deepEqual(library.list().map(item => item.id), ['remote-1', 'local-1']);
  clock += 10;
  assert.equal(library.update('remote-1', { status: 'saved' }).status, 'saved');
  assert.equal(library.remove('local-1'), true);
  assert.equal(library.list().length, 1);
});

test('caixa limita retenção e permite limpar sem tocar em arquivos', () => {
  const library = createWatchPartyLibrary({ storage: fakeStorage(), now: () => 1 });
  for (let i = 0; i < WATCHPARTY_LIBRARY_MAX_ENTRIES + 3; i += 1) {
    library.save({ id: `v-${i}`, title: `Vídeo ${i}`, mode: 'remote', status: 'prepared', url: `https://youtu.be/${i}` });
  }
  assert.equal(library.list().length, WATCHPARTY_LIBRARY_MAX_ENTRIES);
  assert.equal(library.clear(), true);
  assert.deepEqual(library.list(), []);
});
