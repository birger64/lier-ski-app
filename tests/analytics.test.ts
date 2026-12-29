import assert from 'node:assert/strict';
import test from 'node:test';
import { analyticsScreen } from '../src/analyticsScreens';

test('analytics retains historical names without including IDs', () => {
  assert.equal(analyticsScreen('/vaer'), 'TemperatureView');
  assert.equal(analyticsScreen('/vaer/2'), 'TemperatureGraph');
  assert.equal(analyticsScreen('/vaer/3/varsel'), 'WeatherForecast');
  assert.equal(analyticsScreen('/area/15/30'), 'PrepStatusDetail');
  assert.equal(analyticsScreen('/kamera/2'), 'ImageView');
  assert.equal(analyticsScreen('/kamera/20'), 'ImageView');
});

test('analytics ignores redirects, unknown paths and arbitrary deep link text', () => {
  for (const path of ['/', '/other', '/kamera/private', '/area/1/2?q=secret']) {
    assert.equal(analyticsScreen(path), undefined);
  }
});
