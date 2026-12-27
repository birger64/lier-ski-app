import { useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import type { ReactNode } from 'react';
import { useChannel } from './channel';
import { trailAreas, type Site } from './data';
import { Freshness, Page, s } from './ui';

export function AreaGate({ children }: { children: (area: Site) => ReactNode }) {
  const sites = useChannel();
  const { site } = useLocalSearchParams<{ site: string }>();
  const area = trailAreas(sites.data ?? []).find((item) => String(item.id) === site);
  if (area) return children(area);
  return (
    <Page>
      {sites.data ? (
        <Text style={s.body}>Dette løypeområdet er ikke tilgjengelig.</Text>
      ) : (
        <Freshness resource={sites} />
      )}
    </Page>
  );
}
