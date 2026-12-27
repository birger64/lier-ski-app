import { Image, View, Text } from 'react-native';
import type { Log } from './data';
import { s } from './ui';

const styles = [
  { flag: 'canClassic', label: 'Klassisk', image: require('../assets/classic.png') },
  { flag: 'canSkate', label: 'Skøyting', image: require('../assets/skate.png') },
] as const;

export function SkiStyles({ log, showLabels = false }: { log?: Log; showLabels?: boolean }) {
  if (!log || log.logId === 0) return null;
  const enabled = styles.filter(({ flag }) => log[flag] === true);
  if (!enabled.length) return null;
  const size = showLabels ? 32 : 26;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: showLabels ? 16 : 5 }}>
      {enabled.map(({ label, image }) => (
        <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Image
            source={image}
            accessible={!showLabels}
            accessibilityLabel={showLabels ? undefined : label}
            style={{ width: size, height: size }}
          />
          {showLabels && <Text style={[s.body, { flexShrink: 1 }]}>{label}</Text>}
        </View>
      ))}
    </View>
  );
}
