import assert from 'node:assert/strict';
import { formatOccasionDate, getNextMonthlyOccasion } from '../js/occasion-countdown.js';
import { CAT_COAT_PROFILES } from '../js/cat-gallery.js';

const before = getNextMonthlyOccasion(new Date('2026-11-10T15:30:00.000Z'));
assert.deepEqual(before.next, { year: 2026, month: 11, day: 11 });
assert.equal(before.isToday, false);
assert.equal(before.nextAt.toISOString(), '2026-11-11T03:00:00.000Z');
assert.match(formatOccasionDate(before.next), /11 de novembro de 2026/i);

const onDay = getNextMonthlyOccasion(new Date('2026-11-11T15:30:00.000Z'));
assert.equal(onDay.isToday, true);
assert.deepEqual(onDay.next, { year: 2026, month: 12, day: 11 });
assert.equal(onDay.previousAt.toISOString(), '2026-11-11T03:00:00.000Z');
assert.ok(onDay.progressPercent > 0 && onDay.progressPercent < 100);

const yearTurn = getNextMonthlyOccasion(new Date('2026-12-11T03:01:00.000Z'));
assert.deepEqual(yearTurn.next, { year: 2027, month: 1, day: 11 });
assert.equal(CAT_COAT_PROFILES.length, 6);
assert.deepEqual(CAT_COAT_PROFILES.map(cat => cat.label), [
  'Laranja e amarelo', 'Preto', 'Preto e branco', 'Rajado', 'Cinza', 'Branco com cinza',
]);
console.log('OK — mesversário em America/Sao_Paulo e seis pelagens neutras.');
