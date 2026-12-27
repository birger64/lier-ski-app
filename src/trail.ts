import { appConfig } from './config';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import type { Feature, MultiLineString } from 'geojson';

export type Bounds = [number, number, number, number];
export type Trail = {
  stageId: number;
  name: string;
  distanceKm: number;
  ascentM: number;
  gpxUrl: string;
  geometry: Feature<MultiLineString>;
  bounds: Bounds;
  pointCount: number;
  measuredKm: number;
};
export const PREPPA_ORIGIN = appConfig.apiOrigin;

export function resolveGpxUrl(path: unknown): string {
  if (typeof path !== 'string' || !path.trim()) throw new Error('Kartspor mangler.');
  const url = new URL(path.trim(), `${PREPPA_ORIGIN}/`);
  if (url.origin !== PREPPA_ORIGIN || !/^\/map\/[^/]+\.gpx$/iu.test(url.pathname) || url.search || url.hash) {
    throw new Error('Ugyldig adresse til kartsporet.');
  }
  return url.href;
}

type XmlPoint = { '@_lat'?: unknown; '@_lon'?: unknown };
const array = <T,>(value: T | T[] | undefined): T[] => value === undefined ? [] : Array.isArray(value) ? value : [value];

function coordinate(point: XmlPoint): [number, number] {
  const lat = point['@_lat']; const lon = point['@_lon'];
  if (lat === undefined || lon === undefined || String(lat).trim() === '' || String(lon).trim() === '') {
    throw new Error('Kartsporet inneholder et punkt uten koordinater.');
  }
  const y = Number(lat); const x = Number(lon);
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 180 || Math.abs(y) > 90) {
    throw new Error('Kartsporet inneholder ugyldige koordinater.');
  }
  return [x, y];
}

function distance(a: number[], b: number[]): number {
  const r = Math.PI / 180;
  const h = Math.sin((b[1] - a[1]) * r / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin((b[0] - a[0]) * r / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function parseGpx(xml: string): Pick<Trail, 'geometry' | 'bounds' | 'pointCount' | 'measuredKm'> {
  if (xml.length > 5_000_000 || /<!DOCTYPE|<!ENTITY/iu.test(xml) || XMLValidator.validate(xml) !== true) {
    throw new Error('Kartsporet er ikke en gyldig GPX-fil.');
  }
  const document = new XMLParser({ ignoreAttributes: false, removeNSPrefix: true, processEntities: false }).parse(xml);
  const gpx = document.gpx;
  if (!gpx) throw new Error('Kartsporet er ikke en GPX-fil.');
  const coordinates: [number, number][][] = [];
  for (const track of array(gpx.trk)) {
    for (const segment of array(track.trkseg)) {
      const points = array<XmlPoint>(segment.trkpt).map(coordinate);
      if (points.length >= 2) coordinates.push(points);
    }
  }
  for (const route of array(gpx.rte)) {
    const points = array<XmlPoint>(route.rtept).map(coordinate);
    if (points.length >= 2) coordinates.push(points);
  }
  if (!coordinates.length) throw new Error('Kartsporet inneholder ingen linjer.');
  const bounds: Bounds = [Infinity, Infinity, -Infinity, -Infinity];
  let pointCount = 0; let measuredKm = 0;
  for (const segment of coordinates) {
    segment.forEach(([x, y], index) => {
      bounds[0] = Math.min(bounds[0], x); bounds[1] = Math.min(bounds[1], y);
      bounds[2] = Math.max(bounds[2], x); bounds[3] = Math.max(bounds[3], y);
      pointCount++;
      if (index) measuredKm += distance(segment[index - 1], segment[index]);
    });
  }
  return { geometry: { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates } }, bounds, pointCount, measuredKm };
}
