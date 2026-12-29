import assert from 'node:assert/strict';
import test from 'node:test';
import { clockTime, decodeForecast, forecastDay, hourMs, upcoming, windFrom } from '../src/forecastData';

const now = Date.parse('2026-12-29T21:30:00Z');
const hour = {
  timeUtc: '2026-12-29T22:00:00Z', temperatureC: -1.4, precipitationMm: null,
  windSpeedMs: 2.7, windDirectionDegrees: 252, symbolCode: 'cloudy',
};

test('204 hides forecast, malformed response fails, missing precipitation stays unknown', async () => {
  assert.equal(await decodeForecast(new Response(null, { status: 204 })), null);
  await assert.rejects(decodeForecast(Response.json({})));
  const data = await decodeForecast(Response.json({
    updatedAtUtc: new Date(now).toISOString(), isStale: true,
    hours: [hour, { ...hour, timeUtc: 'invalid' }, { ...hour, temperatureC: null }],
  }));
  assert.deepEqual(data?.hours, [hour]);
  assert.equal(data?.isStale, true);
});

test('Oslo hours cross midnight correctly in winter and summer', () => {
  assert.equal(forecastDay(hour.timeUtc, now), 'I dag');
  assert.equal(forecastDay('2026-12-29T23:00:00Z', now), 'I morgen');
  assert.equal(clockTime(hour.timeUtc), '23:00');
  assert.equal(clockTime('2026-06-29T22:00:00Z'), '00:00');
});

test('cached hours expire after their interval, with at most 24 sorted rows', () => {
  const rows = Array.from({ length: 27 }, (_, i) => ({
    ...hour, timeUtc: new Date(now + (i - 2) * hourMs).toISOString(),
  }));
  assert.deepEqual(upcoming([...rows].reverse(), now), rows.slice(2, 26));
  assert.deepEqual(upcoming(rows, now + 25 * hourMs), []);
});

test('wind direction identifies where wind comes from', () => {
  assert.equal(windFrom(252), 'vest');
  assert.equal(windFrom(360), 'nord');
});
