const DEFAULT_TIME_ZONE = 'America/Sao_Paulo';

function getZonedParts(value, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(value);
  return Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
}

function zonedMidnightToEpoch({ year, month, day }, timeZone) {
  const wanted = Date.UTC(year, month - 1, day, 0, 0, 0);
  let guess = wanted;
  for (let i = 0; i < 4; i += 1) {
    const parts = getZonedParts(new Date(guess), timeZone);
    const represented = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    guess += wanted - represented;
  }
  return guess;
}

export function getNextMonthlyOccasion(now = new Date(), day = 11, timeZone = DEFAULT_TIME_ZONE) {
  const instant = now instanceof Date ? new Date(now.getTime()) : new Date(now);
  if (!Number.isFinite(instant.getTime())) throw new TypeError('A data atual precisa ser válida.');
  if (!Number.isInteger(day) || day < 1 || day > 28) throw new RangeError('O dia da ocasião precisa estar entre 1 e 28.');

  const local = getZonedParts(instant, timeZone);
  const targetMonth = new Date(Date.UTC(local.year, local.month - 1 + (local.day >= day ? 1 : 0), 1));
  const next = { year: targetMonth.getUTCFullYear(), month: targetMonth.getUTCMonth() + 1, day };
  const previousMonth = new Date(Date.UTC(next.year, next.month - 2, 1));
  const previous = { year: previousMonth.getUTCFullYear(), month: previousMonth.getUTCMonth() + 1, day };
  const nextAt = zonedMidnightToEpoch(next, timeZone);
  const previousAt = zonedMidnightToEpoch(previous, timeZone);
  const remainingMs = Math.max(0, nextAt - instant.getTime());
  const intervalMs = Math.max(1, nextAt - previousAt);
  const elapsedMs = Math.min(intervalMs, Math.max(0, instant.getTime() - previousAt));

  return Object.freeze({
    timeZone,
    isToday: local.day === day,
    today: Object.freeze({ year: local.year, month: local.month, day: local.day }),
    previous: Object.freeze(previous),
    next: Object.freeze(next),
    previousAt: new Date(previousAt),
    nextAt: new Date(nextAt),
    remainingMs,
    days: Math.floor(remainingMs / 86_400_000),
    hours: Math.floor((remainingMs % 86_400_000) / 3_600_000),
    minutes: Math.floor((remainingMs % 3_600_000) / 60_000),
    progressPercent: Math.min(100, Math.max(0, (elapsedMs / intervalMs) * 100)),
  });
}

export function formatOccasionDate(parts, timeZone = DEFAULT_TIME_ZONE) {
  if (!parts || !Number.isInteger(parts.year) || !Number.isInteger(parts.month) || !Number.isInteger(parts.day)) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12)));
}

export function getDefaultTimeZone() {
  return DEFAULT_TIME_ZONE;
}
