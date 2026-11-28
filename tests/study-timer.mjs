import assert from 'node:assert/strict';
import {
  createStudyTimerState,
  formatStudyTimer,
  setStudyTimerDurations,
  tickStudyTimer,
  toggleStudyTimer,
} from '../js/companion/study-timer.js';

let timer = createStudyTimerState({ focusMinutes: 30, breakMinutes: 7 });
assert.equal(timer.remainingSeconds, 1800);
assert.equal(formatStudyTimer(timer.remainingSeconds), '30:00');

timer = toggleStudyTimer(timer, 1000);
let result = tickStudyTimer(timer, 11000);
assert.equal(result.state.remainingSeconds, 1790);
assert.equal(result.completed, false);

timer = { ...result.state, remainingSeconds: 1, running: true, lastTickAt: 11000 };
result = tickStudyTimer(timer, 12000);
assert.equal(result.completed, true);
assert.equal(result.state.mode, 'break');
assert.equal(result.state.completedSessions, 1);
assert.equal(result.state.running, false);
assert.equal(result.state.remainingSeconds, 420);

timer = setStudyTimerDurations(result.state, { focusMinutes: 45, breakMinutes: 10 });
assert.equal(timer.remainingSeconds, 600);
assert.equal(timer.breakMinutes, 10);
assert.equal(formatStudyTimer(65), '01:05');

console.log('OK — timer local: duração, pausa, transição de foco/intervalo e contagem verificados.');
