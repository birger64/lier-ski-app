const hour = 3_600_000;
const osloHour = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Oslo',
  hour: '2-digit',
  hourCycle: 'h23',
});

export function observationTime(value?: string) {
  if (!value) return NaN;
  if (/(Z|[+-]\d\d:\d\d)$/i.test(value)) return Date.parse(value);
  // Preppa supplies local Oslo wall time for camera images. Match the applicable
  // summer/winter offset independently of the phone's time zone.
  const match = /^\d{4}-\d\d-\d\dT(\d\d):\d\d/.exec(value);
  const wall = Date.parse(value + 'Z');
  if (!match || !Number.isFinite(wall)) return NaN;
  for (const offset of [2, 1]) {
    const instant = wall - offset * hour;
    if (Number(osloHour.format(instant)) === Number(match[1])) return instant;
  }
  return NaN;
}

export function observationAge(time: number, now: number) {
  if (!Number.isFinite(time)) return { status: 'unknown', next: undefined } as const;
  const age = now - time;
  if (age < 0) return { status: 'unknown', next: time } as const;
  if (age < hour) return { status: 'fresh', next: time + hour } as const;
  if (age <= 3 * hour) return { status: 'aging', next: time + 3 * hour + 1 } as const;
  return { status: 'stale', next: undefined } as const;
}
