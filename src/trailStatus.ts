import type { Log } from './data';
import { colors } from './theme';

const osloDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo' });
const norwegianDate = new Intl.DateTimeFormat('nb-NO', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function osloToday(now = new Date()) {
  return osloDate.format(now);
}

export const prepLegend = {
  recent: { color: colors.fresh, label: 'Under 2 dager' },
  mid: { color: colors.aging, label: 'Under 4 dager' },
  week: { color: colors.prepWeek, label: 'Siste uke' },
  unknown: { color: colors.prepUnknown, label: 'Over 7 dager / ukjent' },
  closed: { color: colors.stale, label: 'Ikke skiføre' },
};

function category(days: number, rating?: number): keyof typeof prepLegend {
  if (rating === 0) return 'closed';
  if (!Number.isFinite(days) || days < 0 || days > 7) return 'unknown';
  if (days < 2) return 'recent';
  if (days < 4) return 'mid';
  return 'week';
}

function prepGroup(planned: boolean, days: number) {
  if (planned) return 'planned';
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  return 'other';
}

export function trailStatus(log: Log | undefined, today: string) {
  if (!log || log.logId === 0) {
    return { group: 'other' as const, category: 'unknown' as const, rating: undefined, text: 'Ingen status registrert' };
  }
  const value = log.conditionId;
  const rating = value != null && Number.isInteger(value) && value >= 0 && value <= 5 ? value : undefined;
  const day = log.prepDate?.slice(0, 10);
  const date = day > '2000-01-01' ? Date.parse(day) : NaN;
  // Subtract calendar dates so daylight saving changes never shift a threshold.
  const days = (Date.parse(today) - date) / 86400000;
  const planned = log.nextPrepDate?.slice(0, 10) === today;
  const parts = [];
  if (planned) parts.push('Planlagt i dag');
  if (rating === 0) parts.push('Ikke skiføre');
  else if (!log.isOpen) parts.push('Stengt');
  else if (rating == null) parts.push('Åpen');
  if (days === 0) parts.push('Preparert i dag');
  else if (days === 1) parts.push('Preparert i går');
  else if (days > 0) parts.push('Sist preparert ' + norwegianDate.format(date));
  else if (rating !== 0) parts.push('Prepareringsdato mangler');
  return { group: prepGroup(planned, days), category: category(days, rating), rating, text: parts.join(' · ') };
}
