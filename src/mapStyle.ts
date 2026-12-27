import { colors } from './theme';
import type { StyleSpecification } from 'maplibre-gl';
import type { Trail } from './trail';
export type Basemap = 'topo' | 'topograatone';

export function createMapStyle(trail: Trail, basemap: Basemap) {
  return {
    version: 8,
    sources: {
      kartverket: {
        type: 'raster',
        tiles: [`https://cache.kartverket.no/v1/wmts/1.0.0/${basemap}/default/webmercator/{z}/{y}/{x}.png`],
        tileSize: 256, maxzoom: 18,
        attribution: '© <a href="https://www.kartverket.no/">Kartverket</a>',
      },
      trail: { type: 'geojson', data: trail.geometry },
      start: { type: 'geojson', data: { type: 'Point', coordinates: trail.geometry.geometry.coordinates[0][0] } },
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': colors.background } },
      { id: 'basemap', type: 'raster', source: 'kartverket' },
      { id: 'trail-outline', type: 'line', source: 'trail', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': colors.surface, 'line-width': 8, 'line-opacity': 0.95 } },
      { id: 'trail-line', type: 'line', source: 'trail', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': colors.trail, 'line-width': 4.5 } },
      { id: 'start-point', type: 'circle', source: 'start', paint: { 'circle-radius': 6, 'circle-color': colors.primary, 'circle-stroke-color': colors.surface, 'circle-stroke-width': 3 } },
    ],
  } satisfies StyleSpecification;
}
