import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as Label } from 'react-native-svg';
import { humidity, measuredAt, temperature, type Reading } from './observations';
import { colors } from './theme';
import { s } from './ui';

const day = 24 * 3600000;
const clock = (ms: number) =>
  new Date(ms).toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Oslo' });
const number = (n: number) => n.toLocaleString('nb-NO', { maximumFractionDigits: 1 });

export function WeatherChart({ readings }: { readings: Reading[] }) {
  const [end] = useState(Date.now);
  const start = end - day;
  const [width, setWidth] = useState(320);
  const [selected, setSelected] = useState<number>();
  const points = readings
    .filter((r) => Date.parse(r.time) >= start && Date.parse(r.time) <= end)
    .slice()
    .reverse();
  const temps = points.flatMap((p) =>
    p.temperature != null && Number.isFinite(p.temperature) ? [p.temperature] : [],
  );
  const lowest = temps.length ? Math.min(...temps) : undefined;
  const highest = temps.length ? Math.max(...temps) : undefined;
  const min = lowest != null ? Math.min(0, Math.floor(lowest - 2)) : 0;
  const max = highest != null ? Math.max(0, Math.ceil(highest + 2)) : 1;
  const left = 42,
    right = width - 44,
    top = 25,
    bottom = 202;
  const x = (ms: number) => left + ((ms - start) / day) * (right - left);
  const y = (n: number, low: number, high: number) => bottom - ((n - low) / (high - low)) * (bottom - top);
  const chosen = points.find((p) => Date.parse(p.time) === selected) ?? points[points.length - 1];
  const hasHumidity = points.some((p) => p.humidity != null && p.humidity > 0 && p.humidity <= 100);
  function series(key: 'temperature' | 'humidity', low: number, high: number, color: string) {
    type Point = [number, number];
    const segments: Point[][] = [];
    let segment: Point[] = [];
    for (const p of points) {
      const v = p[key];
      if (v == null || !Number.isFinite(v) || (key === 'humidity' && (v <= 0 || v > 100))) {
        segment = [];
        continue;
      }
      if (!segment.length) segments.push(segment);
      segment.push([x(Date.parse(p.time)), y(v, low, high)]);
    }
    return segments.map((part, i) => {
      const [firstX, firstY] = part[0];
      if (part.length === 1) return <Circle key={i} cx={firstX} cy={firstY} r={3} fill={color} />;
      const line = 'M' + part.join(' L');
      const zero = y(0, low, high);
      return (
        <React.Fragment key={i}>
          {key === 'temperature' && (
            <Path
              d={line + ` L${part[part.length - 1][0]},${zero} L${firstX},${zero} Z`}
              fill={color}
              fillOpacity={0.15}
            />
          )}
          <Path
            d={line}
            fill="none"
            stroke={color}
            strokeWidth={2.5}
            strokeDasharray={key === 'humidity' ? '5 4' : undefined}
          />
        </React.Fragment>
      );
    });
  }
  return (
    <View style={s.row}>
      <Text accessibilityRole="header" style={s.name}>
        Siste døgn
      </Text>
      {lowest != null && highest != null && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 4 }}>
          <Text style={s.body}>Min. <Text style={s.name}>{number(lowest)} °C</Text></Text>
          <Text style={s.body}>Maks. <Text style={s.name}>{number(highest)} °C</Text></Text>
        </View>
      )}
      {!points.length ? (
        <Text style={s.body}>
          Ingen målinger siste døgn.{readings[0] ? ' Siste måling: ' + measuredAt(readings[0].time) : ''}
        </Text>
      ) : (
        <>
          <Pressable
            accessibilityRole="adjustable"
            accessibilityLabel="Målinger siste døgn"
            accessibilityValue={{
              text: measuredAt(chosen.time) + ', ' + temperature(chosen) + ', ' + humidity(chosen),
            }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) => {
              const step = e.nativeEvent.actionName === 'increment' ? 1 : -1;
              const next = points[Math.max(0, Math.min(points.length - 1, points.indexOf(chosen) + step))];
              setSelected(Date.parse(next.time));
            }}
            onLayout={(e) => setWidth(Math.max(120, e.nativeEvent.layout.width))}
            onPress={(e) => {
              const event = e.nativeEvent;
              const localX =
                'offsetX' in event && typeof event.offsetX === 'number' ? event.offsetX : event.locationX;
              const target = start + ((localX - left) / (right - left)) * day;
              setSelected(
                Date.parse(
                  points.reduce((best, p) =>
                    Math.abs(Date.parse(p.time) - target) < Math.abs(Date.parse(best.time) - target)
                      ? p
                      : best,
                  ).time,
                ),
              );
            }}
          >
            <View pointerEvents="none">
              <Svg width="100%" height={235} viewBox={`0 0 ${width} 235`}>
                {[0, 0.25, 0.5, 0.75, 1].map((f) => (
                  <React.Fragment key={f}>
                    <Line x1={left} x2={right} y1={y(f, 0, 1)} y2={y(f, 0, 1)} stroke={colors.border} />
                    {!!temps.length && (
                      <Label
                        x={left - 5}
                        y={y(f, 0, 1) + 4}
                        textAnchor="end"
                        fontSize={11}
                        fill={colors.cold}
                      >
                        {number(min + f * (max - min))}°
                      </Label>
                    )}
                    {hasHumidity && (
                      <Label x={right + 4} y={y(f, 0, 1) + 4} fontSize={11} fill={colors.warm}>
                        {100 * f}%
                      </Label>
                    )}
                    <Label
                      x={left + f * (right - left)}
                      y={224}
                      textAnchor="middle"
                      fontSize={11}
                      fill={colors.muted}
                    >
                      {clock(start + f * day)}
                    </Label>
                  </React.Fragment>
                ))}
                {!!temps.length && (
                  <Line
                    x1={left}
                    x2={right}
                    y1={y(0, min, max)}
                    y2={y(0, min, max)}
                    stroke={colors.muted}
                    strokeWidth={1.3}
                  />
                )}
                {series('temperature', min, max, colors.cold)}
                {series('humidity', 0, 100, colors.warm)}
                {selected != null && (
                  <Line
                    x1={x(selected)}
                    x2={x(selected)}
                    y1={top}
                    y2={bottom}
                    stroke={colors.muted}
                    strokeDasharray="2 3"
                  />
                )}
              </Svg>
            </View>
          </Pressable>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'center',
              columnGap: 18,
              rowGap: 6,
              paddingVertical: 8,
            }}
          >
            {!!temps.length && <LegendItem label="Temperatur (°C)" color={colors.cold} />}
            {hasHumidity && <LegendItem label="Luftfuktighet (%)" color={colors.warm} dashed />}
          </View>
          {!hasHumidity && <Text style={s.meta}>Luftfuktighet mangler</Text>}
          <Text style={s.meta}>{measuredAt(chosen.time)}</Text>
          <Text style={s.body}>
            {temperature(chosen)} · {humidity(chosen)}
          </Text>
        </>
      )}
    </View>
  );
}

function LegendItem({ label, color, dashed = false }: { label: string; color: string; dashed?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Svg width={30} height={14}>
        {!dashed && <Path d="M1 4 H29 V12 H1 Z" fill={color} fillOpacity={0.15} />}
        <Line
          x1={1}
          x2={29}
          y1={dashed ? 7 : 4}
          y2={dashed ? 7 : 4}
          stroke={color}
          strokeWidth={2.5}
          strokeDasharray={dashed ? '5 4' : undefined}
        />
      </Svg>
      <Text style={s.body}>{label}</Text>
    </View>
  );
}
