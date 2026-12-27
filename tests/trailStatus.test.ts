import assert from 'node:assert/strict';
import test from 'node:test';
import { osloToday, trailStatus } from '../src/trailStatus';

const log = {
  stageId: 1, logId: 2, isOpen: true, conditionId: 5, prepDate: '2026-03-30',
  lastUpdated: '2026-03-30T11:00:00', description: '',
};

test('preparation age uses Oslo calendar days across the summer time change', () => {
  const today = osloToday(new Date('2026-03-29T22:01:00Z'));
  assert.equal(today, '2026-03-30');
  const categories = ['recent', 'recent', 'mid', 'mid', 'week', 'week', 'week', 'week', 'unknown'];
  categories.forEach((expected, age) => {
    const status = trailStatus({ ...log, prepDate: '2026-03-' + (30 - age) }, today);
    assert.equal(status.category, expected);
    assert.equal(status.group, age === 0 ? 'today' : age === 1 ? 'yesterday' : 'other');
    assert.equal(status.rating, 5);
  });
});

test('zero stars overrides recency and is distinct from missing data', () => {
  const status = trailStatus({ ...log, conditionId: 0 }, log.prepDate);
  assert.equal(status.category, 'closed');
  assert.equal(status.rating, 0);
  assert.match(status.text, /Ikke skiføre/);
  assert.equal(trailStatus({ ...log, logId: 0 }, log.prepDate).rating, undefined);
  assert.equal(trailStatus({ ...log, prepDate: '2000-01-01' }, log.prepDate).category, 'unknown');
});

test('plans for today take priority while the color reflects the last preparation', () => {
  const today = '2026-03-30';
  const planned = { ...log, nextPrepDate: today };
  assert.equal(trailStatus(planned, today).group, 'planned');
  const older = trailStatus({ ...planned, prepDate: '2026-03-25' }, today);
  assert.equal(older.group, 'planned');
  assert.equal(older.category, 'week');
  assert.equal(trailStatus({ ...planned, nextPrepDate: '2026-03-31' }, today).group, 'today');
  assert.equal(trailStatus({ ...planned, logId: 0 }, today).group, 'other');
  assert.equal(trailStatus(planned, '2026-03-31').group, 'yesterday');
});
