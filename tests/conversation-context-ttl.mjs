import assert from 'node:assert/strict';
import { buildContextualQuestion, CONTINUITY_TTL_MS, resolveLocalContinuity } from '../js/companion/conversation-context.js';

const now = Date.UTC(2026, 10, 29, 3, 0, 0);
const recent = [{ role: 'user', text: 'Me explica fotossíntese', time: now - 2 * 60 * 1000 }];
const resolved = resolveLocalContinuity(recent, 'e por quê?', { now });
assert.equal(resolved.kind, 'continuation');
assert.match(resolved.query, /fotoss/);
assert.equal(buildContextualQuestion(recent, 'e por quê?', { now }), resolved.query);

const expired = [{ role: 'user', text: 'Me explica fotossíntese', time: now - CONTINUITY_TTL_MS - 1 }];
const expiredResult = resolveLocalContinuity(expired, 'e por quê?', { now });
assert.equal(expiredResult.kind, 'standalone');
assert.equal(expiredResult.reason, 'anchor-expired');
assert.equal(expiredResult.query, 'e por quê?');

assert.equal(resolveLocalContinuity([], 'e por quê?', { now }).reason, 'no-anchor');
console.log('OK — contexto local de follow-up respeita TTL, relógio injetado e abstenção sem âncora.');
