export type Hour = {
  timeUtc: string;
  temperatureC: number;
  windSpeedMs: number | null;
  windDirectionDegrees: number | null;
  precipitationMm: number | null;
  symbolCode: string | null;
};

export type ForecastData = {
  updatedAtUtc: string;
  isStale: boolean;
  hours: Hour[];
};

export async function decodeForecast(response: Response): Promise<ForecastData | null> {
  if (response.status === 204) return null;
  const data = await response.json();
  if (!Array.isArray(data?.hours) || !Number.isFinite(Date.parse(data.updatedAtUtc))) {
    throw new Error('Ugyldig værvarsel');
  }
  const hours = data.hours.filter((hour: Hour) =>
    Number.isFinite(hour?.temperatureC) && Number.isFinite(Date.parse(hour.timeUtc)),
  );
  if (!hours.length && data.hours.length) throw new Error('Ugyldige tidspunkt');
  return { updatedAtUtc: data.updatedAtUtc, isStale: data.isStale === true, hours };
}

export const hourMs = 3600000;
export function upcoming(hours: Hour[], now: number) {
  return hours.filter(({ timeUtc }) => {
    const delta = Date.parse(timeUtc) - now;
    return delta > -hourMs && delta <= 24 * hourMs;
  }).sort((a, b) => Date.parse(a.timeUtc) - Date.parse(b.timeUtc)).slice(0, 24);
}

const zone = { timeZone: 'Europe/Oslo' };
const clock = new Intl.DateTimeFormat('nb-NO', { ...zone, hour: '2-digit', minute: '2-digit' });
const date = new Intl.DateTimeFormat('nb-NO', { ...zone, day: 'numeric', month: 'short' });
export const clockTime = (utc: string) => clock.format(new Date(utc));
export function forecastDay(utc: string, now: number) {
  const day = date.format(new Date(utc));
  return day === date.format(now) ? 'I dag' : 'I morgen';
}

export function windFrom(degrees: number) {
  return ['nord', 'nordøst', 'øst', 'sørøst', 'sør', 'sørvest', 'vest', 'nordvest'][Math.round(degrees / 45) % 8];
}
