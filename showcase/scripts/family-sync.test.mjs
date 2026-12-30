import test from 'node:test';
import assert from 'node:assert/strict';
import { collect, decide } from '../src/scripts/family-sync.js';

const letters = { bukwosha_treker: '{"А":null}' };
const remote = { bukwosha_treker: '{"Б":null}' };
const base = { owner: 'family1', revision: 1, base: JSON.stringify(letters) };

test('only learning records from each child profile leave this browser', () => {
  const values = {
    ...letters, bukwosha_tropa: '{"started":false}', bukwosha_daily_1: '{"days":{"2026-12-30":"letter"}}',
    bukwosha_adventure_v1_3: '{"stage":2}', bukwosha_subscription: 'secret', bukwosha_family: '3',
    bukwosha_lesson_1: '{"age":"2-3"}', bukwosha_treker_4: '{}', bukwosha_voice: 'recording',
  };
  assert.deepEqual(Object.keys(collect({ getItem: key => values[key] })),
    ['bukwosha_treker','bukwosha_daily_1','bukwosha_adventure_v1_3']);
});

test('first login, new device, reset, account switch and divergent saves', () => {
  assert.equal(decide('family1', null, letters, { revision: 0, data: {} }), 'save');
  assert.equal(decide('family1', null, {}, { revision: 1, data: remote }), 'restore');
  assert.equal(decide('family1', base, {}, { revision: 1, data: letters }), 'save');
  assert.equal(decide('family1', base, letters, { revision: 2, data: remote }), 'restore');
  assert.equal(decide('family1', base, remote, { revision: 2, data: remote }), 'same');
  assert.equal(decide('family2', base, letters, { revision: 0, data: {} }), 'ask');
  assert.equal(decide('family1', base, {}, { revision: 2, data: remote }), 'ask');
  assert.equal(decide('family1', null, letters, { revision: 1, data: remote }), 'ask');
});
