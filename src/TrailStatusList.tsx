import Ionicons from '@expo/vector-icons/Ionicons';
import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Log, Stage } from './data';
import { SkiStyles } from './SkiStyles';
import { colors } from './theme';
import { osloToday, prepLegend, trailStatus } from './trailStatus';
import { s } from './ui';

type Props = { areaId: number; stages: Stage[]; logs?: Log[]; failed?: boolean };

const previewLimit = 3;

function Toggle({ label, expanded, onPress }: { label: string; expanded: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      onPress={onPress}
      style={[s.button, styles.line]}
    >
      <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} color={colors.accent} size={18} accessible={false} />
      <Text style={s.action}>{label}</Text>
    </Pressable>
  );
}

export function TrailStatusList({ areaId, stages, logs, failed }: Props) {
  const [showAll, setShowAll] = useState(false);
  const [today, setToday] = useState(() => osloToday());
  useEffect(() => {
    const update = () => setToday(osloToday());
    const timer = setInterval(update, 60000);
    const subscription = AppState.addEventListener('change', update);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  const byStage = new Map(logs?.map((log) => [log.stageId, log]));
  const rows = stages.map((stage) => {
    const log = byStage.get(stage.stageId);
    return { stage, log, status: trailStatus(log, today) };
  });
  const remaining = rows.filter((row) => row.status.group === 'other');
  const hasOtherGroups = remaining.length < rows.length;

  function group(items: typeof rows, title?: string) {
    if (!items.length) return null;
    return (
      <>
        {title && <Text accessibilityRole="header" style={styles.heading}>{title}</Text>}
        {items.map(({ stage, log, status }) => (
          <Link key={stage.stageId} href={`/area/${areaId}/${stage.stageId}`} asChild>
            <Pressable
              style={{ ...s.row, ...styles.card, borderLeftColor: prepLegend[status.category].color }}
              accessibilityHint={stage.gpxPath ? 'Åpner løypedetaljer og kart' : 'Åpner løypedetaljer'}
            >
              <View style={{ flex: 1, gap: 5 }}>
                <View style={styles.line}>
                  <Text style={s.name}>{stage.stageName}</Text>
                  {status.rating != null && (
                    <Text
                      style={styles.stars}
                      accessibilityLabel={`Løypeforhold: ${status.rating} av 5 stjerner`}
                    >
                      {'★'.repeat(status.rating) + '☆'.repeat(5 - status.rating)}
                    </Text>
                  )}
                  <SkiStyles log={log} />
                </View>
                {logs && <Text style={s.body}>{status.text}</Text>}
              </View>
              <Ionicons name="chevron-forward" size={22} color={colors.accent} accessible={false} />
            </Pressable>
          </Link>
        ))}
      </>
    );
  }

  if (!rows.length || (!logs && !failed)) return null;
  return (
    <>
      {group(rows.filter((row) => row.status.group === 'planned'), 'Prepareres i dag')}
      {group(rows.filter((row) => row.status.group === 'today'), 'Preparert i dag')}
      {group(rows.filter((row) => row.status.group === 'yesterday'), 'Preparert i går')}
      {group(
        showAll ? remaining : remaining.slice(0, previewLimit),
        hasOtherGroups ? 'Øvrige strekninger' : undefined,
      )}
      {remaining.length > previewLimit && (
        <Toggle
          label={showAll ? 'Vis færre' : `Vis alle ${remaining.length} ${hasOtherGroups ? 'øvrige ' : ''}strekninger`}
          expanded={showAll}
          onPress={() => setShowAll(!showAll)}
        />
      )}
      {logs && (
        <View style={styles.line}>
          {Object.values(prepLegend).map(({ color, label }) => (
            <View key={label} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: color }]} />
              <Text style={s.meta}>{label}</Text>
            </View>
          ))}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.primary, fontWeight: '700', fontSize: 21, marginTop: 8 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 8, borderLeftWidth: 5 },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%' },
  dot: { width: 11, height: 11, borderRadius: 6 },
  stars: { color: colors.rating, fontSize: 21, letterSpacing: 1 },
});
