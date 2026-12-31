import { appConfig } from './config';

export type Site = {
  id: number;
  name: string;
  displayOrder: number;
  showTrailStatus: boolean;
  prepSiteId: number | null;
  showWeather: boolean;
  showWebcam: boolean;
};
export type Stage = { stageId: number; siteId: number; stageName: string; gpxPath: string | null };
export type Detail = {
  id: number;
  siteId: number;
  strekning: string;
  distance: number;
  elevationGain: number;
  gpxPath: string | null;
};
export type Log = {
  logId?: number;
  conditionId?: number;
  canClassic?: boolean;
  canSkate?: boolean;
  stageId: number;
  isOpen: boolean;
  prepDate: string;
  nextPrepDate?: string | null;
  description: string;
  lastUpdated: string;
};
export type News = { id: number; updateTime: string; latestNews: string };

export const sitesPath = `/api/channels/${appConfig.channelKey}/sites`;
export function withDebugArea(sites: Site[]): Site[] {
  if (sites.some((site) => site.id === 9 || (site.showTrailStatus && site.prepSiteId === 9))) return sites;
  return [...sites, {
    id: 9,
    name: 'Vestmarka',
    displayOrder: Number.MAX_SAFE_INTEGER,
    showTrailStatus: true,
    prepSiteId: 9,
    showWeather: false,
    showWebcam: false,
  }];
}

export function visibleStation(sites: Site[], id: string, feature: 'showWeather' | 'showWebcam') {
  return sites.find((row) => String(row.id) === id && row[feature]);
}
export function trailAreas(sites: Site[]) {
  return sites
    .filter((site) => site.showTrailStatus && site.prepSiteId != null)
    .sort((a, b) => a.displayOrder - b.displayOrder);
}
export function areaStages(stages: Stage[], area: Site) {
  return stages.filter((stage) => stage.siteId === area.prepSiteId);
}
export function list<T>(value: unknown): T[] {
  if (!Array.isArray(value)) throw new Error('Uventet svar fra Preppa.');
  return value;
}
export function displayDate(value: string) {
  const date = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  return Number.isFinite(date.getTime())
    ? date.toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Ukjent dato';
}
