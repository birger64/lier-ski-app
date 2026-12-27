import React, { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as Label } from 'react-native-svg';
import { ObservationCard } from './ObservationCard';
import { list } from './data';
import { measuredAt } from './observations';
import { colors } from './theme';
import { Freshness, Heading, s } from './ui';
import { useResource } from './useResource';

type Sample = { time: string; depth: number };
async function decodeSnowDepths(response: Response) {
  return list<Sample>(await response.json())
    .flatMap((row) => {
      if (!Number.isFinite(row?.depth) || row.depth < 0 || typeof row.time !== 'string') return [];
      // SnowDepthsController stores UtcNow, but SQL timestamps may arrive without an offset.
      const time = /(?:Z|[+-]\d\d:\d\d)$/i.test(row.time) ? row.time : row.time + 'Z';
      const instant = Date.parse(time);
      return Number.isFinite(instant) ? [{ time: new Date(instant).toISOString(), depth: row.depth }] : [];
    })
    .sort((a, b) => a.time.localeCompare(b.time));
}
const formatDepth = (depth: number) => depth.toLocaleString('nb-NO', { maximumFractionDigits: 1 });
const tickDate = new Intl.DateTimeFormat('nb-NO', {
  timeZone: 'Europe/Oslo',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});
function SnowChart({ samples }: { samples: Sample[] }) {
  const [width, setWidth] = useState(300);
  const end = Date.parse(samples[samples.length - 1].time);
  const duration = 48 * 3600000;
  const start = end - duration;
  const visible = samples.filter((row) => Date.parse(row.time) >= start);
  const max = Math.max(20, 2 * Math.ceil(Math.max(...visible.map((row) => row.depth)) / 2));
  const left = 45,
    right = width - 8,
    top = 12,
    bottom = 130;
  const x = (time: string) => left + ((Date.parse(time) - start) / duration) * (right - left);
  const y = (depth: number) => bottom - (depth / max) * (bottom - top);
  const line = visible.map((row, i) => (i ? 'L' : 'M') + x(row.time) + ',' + y(row.depth)).join(' ');
  const last = visible[visible.length - 1];
  return (
    <View
      onLayout={(e) => setWidth(Math.max(160, e.nativeEvent.layout.width))}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Snødybde over to døgn, fra ${formatDepth(Math.min(...visible.map((r) => r.depth)))} til ${formatDepth(Math.max(...visible.map((r) => r.depth)))} centimeter.`}
    >
      <Svg width="100%" height={160} viewBox={`0 0 ${width} 160`}>
        {[0, max / 2, max].map((n) => (
          <React.Fragment key={n}>
            <Line x1={left} x2={right} y1={y(n)} y2={y(n)} stroke={colors.border} />
            <Label x={left - 5} y={y(n) + 4} textAnchor="end" fontSize={11} fill={colors.muted}>
              {formatDepth(n)} cm
            </Label>
          </React.Fragment>
        ))}
        <Path
          d={line + ` L${right},${bottom} L${x(visible[0].time)},${bottom} Z`}
          fill={colors.accent}
          fillOpacity={0.15}
        />
        <Path d={line} fill="none" stroke={colors.accent} strokeWidth={2.5} />
        <Circle cx={x(last.time)} cy={y(last.depth)} r={3} fill={colors.accent} />
        <Label x={left} y={152} fontSize={11} fill={colors.muted}>
          {tickDate.format(start)}
        </Label>
        <Label x={right} y={152} textAnchor="end" fontSize={11} fill={colors.muted}>
          {tickDate.format(end)}
        </Label>
      </Svg>
    </View>
  );
}
export function SnowDepthSection() {
  const resource = useResource('/api/SnowDepths', decodeSnowDepths);
  const samples = resource.data;
  const latest = samples?.[samples.length - 1];
  return (
    <>
      <Heading>Snødybde på Martinsløkka</Heading>
      <ObservationCard timestamp={latest?.time}>
        {latest && samples ? (
          <>
            <Text style={[s.name, { fontSize: 32 }]}>{formatDepth(latest.depth)} cm</Text>
            <Text style={s.meta}>Målt {measuredAt(latest.time)}</Text>
            <SnowChart samples={samples} />
          </>
        ) : (
          samples && <Text style={s.body}>Ingen snødybdemålinger.</Text>
        )}
        {(!samples || resource.cached) && <Freshness resource={resource} />}
      </ObservationCard>
    </>
  );
}
