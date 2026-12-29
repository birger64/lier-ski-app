import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { Site } from './data';
import { clockTime, decodeForecast, forecastDay, upcoming, windFrom, type Hour } from './forecastData';
import { measuredAt } from './observations';
import { colors } from './theme';
import { Action, Heading, Page, s } from './ui';
import { useResource } from './useResource';
import { weatherSymbol } from './weatherSymbols';

const number = new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 1 });
function conditions(hour: Hour) {
  const [description, image] = weatherSymbol(hour.symbolCode);
  const temperature = number.format(hour.temperatureC) + '°';
  const wind = Number.isFinite(hour.windSpeedMs) ? number.format(hour.windSpeedMs!) + ' m/s' : '–';
  const rain = Number.isFinite(hour.precipitationMm) ? number.format(hour.precipitationMm!) + ' mm' : '–';
  const from = hour.windDirectionDegrees;
  const direction = wind !== '–' && from != null && Number.isFinite(from) && from >= 0 && from <= 360 ? from : null;
  const label = [description, temperature, wind === '–' ? 'Vind mangler' :
    wind + (direction == null ? '' : ' fra ' + windFrom(direction))].join(', ');
  return { description, image, temperature, wind, rain, direction, label };
}

function Wind({ wind, direction }: ReturnType<typeof conditions>) {
  return (
    <View style={styles.wind}>
      {direction != null && (
        <Ionicons name="arrow-down" size={17} color={colors.accent}
          style={{ transform: [{ rotate: direction + 'deg' }] }} />
      )}
      <Text style={s.body}>{wind}</Text>
    </View>
  );
}

function Preview({ site, hour, now }: { site: Site; hour: Hour; now: number }) {
  const info = conditions(hour);
  const when = (forecastDay(hour.timeUtc, now) === 'I morgen' ? 'i morgen ' : '') + 'kl. ' + clockTime(hour.timeUtc);
  return (
    <Link href={`/vaer/${site.id}/varsel`} asChild>
      <Pressable style={styles.preview} accessibilityLabel={`Værvarsel ${when}, ${info.label}. Se neste 24 timer`}>
        <Text style={s.name}>Værvarsel {when}</Text>
        <View style={styles.summary}>
          {info.image && <Image source={info.image} style={{ width: 54, height: 54 }} />}
          <View style={{ flexGrow: 1, flexShrink: 1 }}>
            <Text style={styles.temperature}>{info.temperature}C</Text>
            <Text style={s.body}>{info.description}</Text>
          </View>
          <Wind {...info} />
        </View>
        <View style={styles.more}>
          <Text style={[s.action, { flex: 1 }]}>Se varsel for neste 24 timer</Text>
          <Ionicons name="chevron-forward" size={20} color={colors.accent} />
        </View>
      </Pressable>
    </Link>
  );
}

function Timetable({ hours, now }: { hours: Hour[]; now: number }) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 390;
  return (
    <>
      {['I dag', 'I morgen'].map(day => {
        const rows = hours.filter(hour => forecastDay(hour.timeUtc, now) === day);
        if (!rows.length) return null;
        return (
          <View key={day} style={[s.row, { paddingHorizontal: 12 }]}>
            <Text accessibilityRole="header" style={s.name}>{day}</Text>
            {!stacked && (
              <View style={styles.line}>
                <Text style={styles.time}>Kl.</Text>
                <Text style={styles.icon}>Vær</Text>
                <Text style={styles.value}>Temp.</Text>
                <Text style={styles.value}>Nedbør</Text>
                <Text style={styles.last}>Vind</Text>
              </View>
            )}
            {rows.map(hour => {
              const info = conditions(hour);
              const time = clockTime(hour.timeUtc);
              const rain = info.rain === '–' ? 'Nedbør mangler' : info.rain + ' nedbør';
              return (
                <View key={hour.timeUtc} accessible accessibilityLabel={`Klokken ${time}, ${info.label}, ${rain}`}
                  style={styles.entry}>
                  <View style={styles.line}>
                    <Text style={[styles.time, s.body]}>{time}</Text>
                    {info.image ? <Image source={info.image} style={styles.icon} /> : <Text style={styles.icon}>–</Text>}
                    <Text style={[styles.value, s.body, { fontWeight: '700' }]}>{info.temperature}</Text>
                    {!stacked && <Text style={[styles.value, s.body]}>{info.rain}</Text>}
                    <View style={styles.last}><Wind {...info} /></View>
                  </View>
                  {stacked && <Text style={s.meta}>{info.description} · {rain}</Text>}
                </View>
              );
            })}
          </View>
        );
      })}
    </>
  );
}

export function Forecast({ site, expanded = false }: { site: Site; expanded?: boolean }) {
  const { data, cached, failed, retry } = useResource('/api/WeatherForecast/' + site.id, decodeForecast);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, [data]);
  const hours = upcoming(data?.hours ?? [], now);
  const first = hours[0];
  const stale = cached || data?.isStale;
  const content = data && first ? (
    <>
      {!expanded && <Preview site={site} hour={first} now={now} />}
      <Text style={stale ? styles.warning : s.meta}>
        {stale ? 'Viser lagret varsel fra ' : 'Varsel oppdatert '}{measuredAt(data.updatedAtUtc)}
      </Text>
      {expanded && <Timetable hours={hours} now={now} />}
      <Text style={s.meta}>
        <Link style={styles.link} href="https://api.met.no/weatherapi/locationforecast/2.0/documentation">Meteorologisk institutt</Link>
        {' · '}<Link style={styles.link} href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Link>
        {' · Utvalg av timer, avrundede verdier'}
      </Text>
    </>
  ) : data === null ? (
    expanded ? <Text style={s.body}>Det finnes ikke værvarsel for denne stasjonen.</Text> : null
  ) : failed || data ? (
    <View style={s.row}>
      <Text style={s.body}>Værvarselet er midlertidig utilgjengelig.</Text>
      <Action label="Prøv igjen" onPress={retry} />
    </View>
  ) : <Text style={s.meta}>Henter værvarsel …</Text>;

  if (!expanded) return content;
  return (
    <Page refresh={[retry]}>
      <Stack.Screen options={{ title: 'Værvarsel' }} />
      <Heading>{site.name}</Heading>
      {content}
    </Page>
  );
}

const styles = StyleSheet.create({
  // Link asChild merges the child's style as an object, including on web.
  preview: { ...s.row, gap: 12 },
  summary: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  temperature: { color: colors.primary, fontSize: 26, fontWeight: '700' },
  more: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderColor: colors.border, paddingTop: 12 },
  line: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  entry: { borderTopWidth: 1, borderColor: colors.border, paddingVertical: 7, gap: 4 },
  time: { color: colors.muted, minWidth: 46, fontVariant: ['tabular-nums'] },
  icon: { width: 36, height: 36, textAlign: 'center', lineHeight: 36, color: colors.muted },
  value: { flexGrow: 1, flexBasis: 60, textAlign: 'right', color: colors.muted, fontVariant: ['tabular-nums'] },
  last: { flexGrow: 1, flexBasis: 94, textAlign: 'right', color: colors.muted },
  wind: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 3 },
  warning: { ...s.meta, color: colors.error },
  link: { color: colors.accent, textDecorationLine: 'underline' },
});
