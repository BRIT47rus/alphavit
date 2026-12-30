import test from 'node:test';
import assert from 'node:assert/strict';
import { dayCycle } from '../src/day-cycle.js';

const at = (hours, minutes = 0) => new Date(2026, 11, 30, hours, minutes);

test('Переходы по часам сохраняют границы сна котёнка', () => {
  for (const [hour, minute, phase] of [
    [0, 0, 'night'], [6, 59, 'night'], [7, 0, 'morning'], [10, 0, 'day'],
    [17, 30, 'evening'], [19, 59, 'evening'], [20, 0, 'night'], [23, 59, 'night'],
  ]) {
    assert.equal(dayCycle('auto', at(hour, minute)).phase, phase);
  }
  assert.deepEqual(dayCycle(undefined, at(7)).weights, {morning:.5, day:0, evening:0, night:.5});
  let prev = dayCycle('auto', at(23, 59)).weights;
  for (let minute = 0; minute < 1440; minute++) {
    const {weights} = dayCycle('auto', at(0, minute));
    assert.equal(Object.values(weights).reduce((a,b) => a+b), 1);
    for (const k in weights) assert.ok(Math.abs(weights[k] - prev[k]) < .013);
    prev = weights;
  }
});

test('Ручное время не зависит от часов устройства', () => {
  for (const time of ['morning', 'day', 'evening', 'night']) {
    for (const hour of [2, 8, 14, 18]) {
      const {phase, weights} = dayCycle(time, at(hour));
      assert.equal(phase, time);
      assert.equal(weights[time], 1);
    }
  }
});
