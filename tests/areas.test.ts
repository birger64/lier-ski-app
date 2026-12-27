import test from 'node:test';
import assert from 'node:assert/strict';
import { areaStages, trailAreas, type Site } from '../src/data';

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
