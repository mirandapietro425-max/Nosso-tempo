const MIN_MINUTES = 1;
const MAX_MINUTES = 180;

function clampMinutes(value, fallback) {
  const minutes = Number(value);
  if (!Number.isFinite(minutes)) return fallback;
  return Math.max(MIN_MINUTES, Math.min(MAX_MINUTES, Math.round(minutes)));
}

export function createStudyTimerState(value = {}) {
  const focusMinutes = clampMinutes(value.focusMinutes, 25);
  const breakMinutes = clampMinutes(value.breakMinutes, 5);
  const mode = value.mode === 'break' ? 'break' : 'focus';
  const defaultSeconds = (mode === 'break' ? breakMinutes : focusMinutes) * 60;
  const remainingSeconds = Number.isFinite(Number(value.remainingSeconds))
    ? Math.max(0, Math.min(defaultSeconds, Math.floor(Number(value.remainingSeconds))))
    : defaultSeconds;
  return {
    focusMinutes,
    breakMinutes,
    mode,
    remainingSeconds,
    running: Boolean(value.running),
    lastTickAt: Number(value.lastTickAt) || null,
    completedSessions: Math.max(0, Math.floor(Number(value.completedSessions) || 0)),
  };
}

export function setStudyTimerDurations(state, { focusMinutes, breakMinutes } = {}) {
  const next = createStudyTimerState({ ...state, focusMinutes, breakMinutes });
  const currentLimit = (next.mode === 'break' ? next.breakMinutes : next.focusMinutes) * 60;
  if (!state?.running) next.remainingSeconds = currentLimit;
  return next;
}

export function toggleStudyTimer(state, now = Date.now()) {
  const current = createStudyTimerState(state);
  if (current.running) return { ...current, running: false, lastTickAt: null };
  return { ...current, running: true, lastTickAt: Number(now) || Date.now() };
}

export function resetStudyTimer(state) {
  const current = createStudyTimerState(state);
  return createStudyTimerState({ ...current, running: false, lastTickAt: null, remainingSeconds: (current.mode === 'break' ? current.breakMinutes : current.focusMinutes) * 60 });
}

export function tickStudyTimer(state, now = Date.now()) {
  const current = createStudyTimerState(state);
  if (!current.running || !current.lastTickAt) return { state: current, completed: false };
  const elapsed = Math.max(0, Math.floor((Number(now) - current.lastTickAt) / 1000));
  if (!elapsed) return { state: current, completed: false };
  const remaining = current.remainingSeconds - elapsed;
  if (remaining > 0) return { state: { ...current, remainingSeconds: remaining, lastTickAt: Number(now) }, completed: false };
  const nextMode = current.mode === 'focus' ? 'break' : 'focus';
  const nextSeconds = (nextMode === 'break' ? current.breakMinutes : current.focusMinutes) * 60;
  return {
    state: {
      ...current,
      mode: nextMode,
      remainingSeconds: nextSeconds,
      running: false,
      lastTickAt: null,
      completedSessions: current.completedSessions + (current.mode === 'focus' ? 1 : 0),
    },
    completed: true,
  };
}

export function formatStudyTimer(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}
