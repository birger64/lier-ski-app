import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import test from 'node:test';
import { parseGpx, resolveGpxUrl } from '../src/trail';

test('real Tverråsrunden GPX stays in the expected area and has plausible length', () => {
  const trail = parseGpx(readFileSync(new URL('./fixtures/tverrasrunden.gpx', import.meta.url), 'utf8'));
  assert.ok(trail.pointCount > 100);
  assert.ok(Math.abs(trail.measuredKm - 5.5967) < 0.01);
  const [west, south, east, north] = trail.bounds;
  assert.ok(west > 10 && east < 10.3 && south > 59.7 && north < 59.9);
  assert.ok(west < east && south < north);
});

test('separate segments remain separate, with no artificial joining distance', () => {
  const trail = parseGpx('<gpx><trk><trkseg><trkpt lat="59" lon="10"/><trkpt lat="59" lon="10.001"/></trkseg><trkseg><trkpt lat="60" lon="11"/><trkpt lat="60" lon="11.001"/></trkseg></trk></gpx>');
  assert.equal(trail.geometry.geometry.coordinates.length, 2);
  assert.ok(trail.measuredKm < 0.2);
});

test('namespaced GPX routes use longitude/latitude GeoJSON order', () => {
  const trail = parseGpx('<g:gpx xmlns:g="http://www.topografix.com/GPX/1/1"><g:rte><g:rtept lat="59.8" lon="10.1"/><g:rtept lat="59.9" lon="10.2"/></g:rte></g:gpx>');
  assert.deepEqual(trail.geometry.geometry.coordinates[0][0], [10.1, 59.8]);
});

test('malformed, empty, missing and out-of-range coordinates are rejected', () => {
  for (const xml of ['<html/>', '<gpx>', '<gpx/>', '<gpx><trk><trkseg><trkpt lat="91" lon="10"/><trkpt lat="59" lon="10"/></trkseg></trk></gpx>', '<gpx><rte><rtept lon="10"/><rtept lat="59" lon="10"/></rte></gpx>']) {
    assert.throws(() => parseGpx(xml));
  }
});

test('only GPX files in the Preppa map directory can be fetched', () => {
  assert.equal(resolveGpxUrl('./map/tverrasrunden.gpx'), 'https://www.preppa.net/map/tverrasrunden.gpx');
  for (const path of [null, '', 'https://example.org/map/trail.gpx', '//example.org/map/trail.gpx', '/api/WeatherData?s=x', 'map/../secret.gpx', 'map/trail.gpx?x=1']) assert.throws(() => resolveGpxUrl(path));
});
