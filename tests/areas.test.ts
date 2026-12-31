import test from 'node:test';
import assert from 'node:assert/strict';
import { areaStages, trailAreas, visibleStation, withDebugArea, type Site } from '../src/data';

test('debug mode adds Vestmarka once for trails only and leaves channel data intact', () => {
  const sites: Site[] = [];
  const debug = withDebugArea(sites);
  assert.deepEqual(sites, []);
  assert.deepEqual(trailAreas(debug).map(area => [area.id, area.prepSiteId]), [[9, 9]]);
  assert.deepEqual(withDebugArea(debug), debug);
  assert.equal(visibleStation(debug, '9', 'showWeather'), undefined);
  assert.equal(visibleStation(debug, '9', 'showWebcam'), undefined);
});

test('a weather station linked to a prep site is not a selectable trail area unless enabled', () => {
  const site: Site = {
    id: 2,
    name: 'Værstasjon',
    displayOrder: 1,
    showTrailStatus: false,
    prepSiteId: 15,
    showWeather: true,
    showWebcam: false,
  };
  const area = { ...site, id: 90, showTrailStatus: true, displayOrder: 10 };
  assert.deepEqual(trailAreas([site, area, { ...area, prepSiteId: null }]), [area]);
  const stage = { stageId: 14, siteId: 15, stageName: 'Løype', gpxPath: null };
  assert.deepEqual(areaStages([stage, { ...stage, siteId: 90 }], area), [stage]);
  assert.deepEqual(trailAreas([]), []);
});

test('direct forecast links require a visible weather station and its own ID', () => {
  const site: Site = {
    id: 3, name: 'Test', displayOrder: 1, showTrailStatus: false,
    prepSiteId: 15, showWeather: true, showWebcam: true,
  };
  assert.equal(visibleStation([site], '3', 'showWeather'), site);
  assert.equal(visibleStation([site], '15', 'showWeather'), undefined);
  assert.equal(visibleStation([{ ...site, showWeather: false }], '3', 'showWeather'), undefined);
  assert.equal(visibleStation([], '3', 'showWeather'), undefined);
});
