import test from 'node:test';
import assert from 'node:assert/strict';
import { observationAge, observationTime } from '../src/observationAge';

test('age changes at 60 minutes and strictly after 180 minutes', () => {
  const time = 1000;
  for (const [age, status] of [
    [-1, 'unknown'],
    [0, 'fresh'],
    [3599999, 'fresh'],
    [3600000, 'aging'],
    [10800000, 'aging'],
    [10800001, 'stale'],
  ] as const) {
    assert.equal(observationAge(time, time + age).status, status);
  }
  assert.equal(observationAge(NaN, time).status, 'unknown');
});
test('camera timestamps use Oslo time in winter and summer', () => {
  for (const [local, offset] of [
    ['2026-12-26T10:00:00.123', '+01:00'],
    ['2026-06-26T10:00:00', '+02:00'],
  ]) {
    assert.equal(observationTime(local), observationTime(local + offset));
  }
  assert.ok(Number.isNaN(observationTime('invalid')));
});
