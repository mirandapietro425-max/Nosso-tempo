import test from 'node:test';
import assert from 'node:assert/strict';
import { createObjectUrlLease } from '../js/companion/object-url-lease.js';

function fakeUrlApi() {
  let nextId = 0;
  const revoked = [];
  return {
    revoked,
    createObjectURL(file) {
      assert.ok(file, 'a selected file is required');
      nextId += 1;
      return `blob:test-${nextId}`;
    },
    revokeObjectURL(url) {
      revoked.push(url);
    },
  };
}

test('keeps the temporary object URL in memory and revokes it when replaced', () => {
  const api = fakeUrlApi();
  const lease = createObjectUrlLease(api);
  const firstFile = { name: 'first.mp4' };
  const secondFile = { name: 'second.webm' };

  assert.equal(lease.create(firstFile), 'blob:test-1');
  assert.equal(lease.current(), 'blob:test-1');
  assert.deepEqual(api.revoked, []);

  assert.equal(lease.create(secondFile), 'blob:test-2');
  assert.deepEqual(api.revoked, ['blob:test-1']);
  assert.equal(lease.current(), 'blob:test-2');
});

test('cancel revokes the active URL once and leaves no local reference', () => {
  const api = fakeUrlApi();
  const lease = createObjectUrlLease(api);

  lease.create({ name: 'private-local-video.mp4' });
  assert.equal(lease.revoke(), true);
  assert.equal(lease.current(), '');
  assert.equal(lease.revoke(), false);
  assert.deepEqual(api.revoked, ['blob:test-1']);
});

test('a failed URL creation does not retain an active URL', () => {
  const api = fakeUrlApi();
  const lease = createObjectUrlLease({
    ...api,
    createObjectURL() { throw new Error('unsupported'); },
  });

  assert.throws(() => lease.create({ name: 'unsupported.mp4' }), /unsupported/);
  assert.equal(lease.current(), '');
});
