import { useEffect, useState, type PropsWithChildren } from 'react';
import { AppState, View } from 'react-native';
import { s } from './ui';
import { colors } from './theme';
import { observationTime, observationAge } from './observationAge';

export function ObservationCard({ timestamp, children }: PropsWithChildren<{ timestamp?: string }>) {
  const [now, setNow] = useState(Date.now);
  const { status, next } = observationAge(observationTime(timestamp), now);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    // Re-evaluate on resume, including cards that crossed a threshold in the background.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    const timer =
      next === undefined
        ? undefined
        : setTimeout(refresh, Math.min(2_147_483_647, Math.max(1, next - Date.now())));
    return () => {
      subscription.remove();
      clearTimeout(timer);
    };
  }, [next]);
  useEffect(() => {
    setNow(Date.now());
  }, [timestamp]);
  return (
    <View
      style={[
        s.row,
        { borderLeftWidth: 5, borderLeftColor: status === 'unknown' ? colors.border : colors[status] },
      ]}
    >
      {children}
    </View>
  );
}
