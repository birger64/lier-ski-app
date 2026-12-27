import { appConfig } from './config';
import { list } from './data';
import { useResource } from './useResource';

export type Reading = { time: string; temperature: number | null; humidity: number | null };
export type Picture = { modifiedDate: string; href: string };

async function decodeWeather(response: Response) {
  return list<Reading>(await response.json())
    .filter((row) => Number.isFinite(Date.parse(row.time)))
    .sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
}
async function decodeCamera(response: Response) {
  const rows = list<Picture>(await response.json()).filter(
    (row) => typeof row.href === 'string' && typeof row.modifiedDate === 'string',
  );
  return rows
    .sort((a, b) => b.modifiedDate.localeCompare(a.modifiedDate))
    .flatMap((row) => {
      const url = new URL(row.href, appConfig.apiOrigin);
      return url.origin === appConfig.apiOrigin ? [{ ...row, href: url.href }] : [];
    });
}
export const useWeather = (site: number) => useResource(`/api/WeatherData/${site}?hours=48`, decodeWeather);
export const useCamera = (site: number) => useResource(`/api/WebCamPictures/${site}`, decodeCamera);
export function measuredAt(value: string) {
  // Camera timestamps are Oslo wall times without an offset. Preserve the time supplied by Preppa.
  if (/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(value) && !/(Z|[+-]\d\d:\d\d)$/i.test(value)) {
    const [year, month, day] = value.slice(0, 10).split('-');
    return `${day}.${month}.${year} kl. ${value.slice(11, 16)}`;
  }
  return new Date(value).toLocaleString('nb-NO', {
    timeZone: 'Europe/Oslo',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
export function temperature(row: Reading) {
  return Number.isFinite(row.temperature)
    ? row.temperature!.toLocaleString('nb-NO', { maximumFractionDigits: 1 }) + ' °C'
    : 'Temperatur mangler';
}
export function humidity(row: Reading) {
  return row.humidity != null && row.humidity > 0 && row.humidity <= 100
    ? Math.round(row.humidity) + ' % luftfuktighet'
    : 'Luftfuktighet mangler';
}
