import { useMemo, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import TrailMap from './TrailMap';
import type { Detail } from './data';
import type { Basemap } from './mapStyle';
import { colors } from './theme';
import { parseGpx, resolveGpxUrl } from './trail';
import { Action, Freshness, s } from './ui';
import { useResource } from './useResource';

const decode = async (response: Response) => parseGpx(await response.text());
export default function StageMap({ detail }: { detail: Detail }) {
  let url: string;
  try {
    url = resolveGpxUrl(detail.gpxPath);
  } catch {
    return <Text style={s.meta}>Kartsporet har en ugyldig adresse.</Text>;
  }
  return <LoadedMap key={url} detail={detail} url={url} />;
}
function LoadedMap({ detail, url }: { detail: Detail; url: string }) {
  const track = useResource(new URL(url).pathname, decode);
  const [basemap, setBasemap] = useState<Basemap>('topo');
  const [fit, setFit] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const trail = useMemo(
    () =>
      track.data && {
        ...track.data,
        stageId: detail.id,
        name: detail.strekning,
        distanceKm: detail.distance,
        ascentM: detail.elevationGain,
        gpxUrl: url,
      },
    [track.data, detail, url],
  );
  return (
    <>
      {trail && (
        <>
          <View style={styles.toolbar}>
            <Action
              label={basemap === 'topo' ? 'Vis gråtonekart' : 'Vis topografisk kart'}
              onPress={() => setBasemap((b) => (b === 'topo' ? 'topograatone' : 'topo'))}
            />
            <Action label="Vis hele løypa" onPress={() => setFit((n) => n + 1)} />
          </View>
          <View style={styles.map}>
            <TrailMap trail={trail} basemap={basemap} fitRequest={fit} onMapError={setError} />
          </View>
          {error && (
            <Text accessibilityRole="alert" style={s.meta}>
              {error}
            </Text>
          )}
          <Text style={s.meta}>Løypetrasé fra Preppa · Kart © Kartverket</Text>
          <Action
            label="Åpne GPX ↗"
            onPress={() => void Linking.openURL(url).catch(() => setError('Kunne ikke åpne GPX-filen.'))}
          />
        </>
      )}
      <Freshness resource={track} />
    </>
  );
}
const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  map: { height: 420, borderRadius: 12, overflow: 'hidden', borderColor: colors.border, borderWidth: 1 },
});
