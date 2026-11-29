import test from 'node:test';
import assert from 'node:assert/strict';
import { doc, onSnapshot } from '../js/watchparty-remote.js';

const flush = () => new Promise(resolve => setImmediate(resolve));

test('poll confirmado carrega metadados remotos e heartbeat recupera após erro mesmo sem mudança', async t => {
  const originalFetch = globalThis.fetch;
  const originalWindow = globalThis.window;
  let intervalTick = null;
  let failNextRequest = false;
  const received = [];
  const failures = [];
  let successCount = 0;

  globalThis.window = {
    setInterval(callback) { intervalTick = callback; return 1; },
    clearInterval() { intervalTick = null; },
  };
  globalThis.fetch = async () => {
    if (failNextRequest) throw new Error('offline');
    return {
      ok: true,
      async json() { return { data: { session: { status: 'active', sessionId: 'test-session' } } }; },
    };
  };

  const reference = doc({}, 'watchparty', 'session');
  const unsubscribe = onSnapshot(reference, snapshot => received.push(snapshot), error => failures.push(error), () => { successCount += 1; });
  t.after(() => {
    unsubscribe();
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  });
  await flush();

  assert.equal(received.length, 1);
  assert.deepEqual(received[0].metadata, { fromCache: false, hasPendingWrites: false });
  assert.equal(received[0].data().status, 'active');
  assert.equal(successCount, 1);
  assert.equal(typeof intervalTick, 'function');

  await intervalTick();
  assert.equal(received.length, 1, 'unchanged session data is still deduplicated');
  assert.equal(successCount, 2, 'a successful unchanged poll still confirms connectivity');

  failNextRequest = true;
  await intervalTick();
  assert.equal(failures.length, 1);
  assert.match(failures[0].message, /offline/);

  failNextRequest = false;
  await intervalTick();
  assert.equal(received.length, 1);
  assert.equal(successCount, 3, 'a later successful poll reports recovery without replaying session data');
});
