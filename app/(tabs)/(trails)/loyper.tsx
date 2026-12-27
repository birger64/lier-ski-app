import { Link } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { SponsorBanner } from '../../../src/SponsorBanner';
import { useChannel } from '../../../src/channel';
import { trailAreas } from '../../../src/data';
import { Action, Freshness, Heading, Page, s } from '../../../src/ui';

export default function Home() {
  const sites = useChannel();
  const areas = trailAreas(sites.data ?? []);
  return (
    <Page>
      <Heading>Løypeområder</Heading>
      {areas.map((site) => (
        <Link key={site.id} href={`/area/${site.id}`} asChild>
          <Pressable style={s.row}>
            <Text style={s.name}>{site.name}</Text>
            <Text style={s.action}>Løypestatus og meldinger ›</Text>
          </Pressable>
        </Link>
      ))}
      {sites.data && !areas.length && <Text style={s.body}>Ingen løypeområder er publisert.</Text>}
      <Freshness resource={sites} />
      {sites.data && !sites.cached && <Action label="Oppdater områder" onPress={sites.retry} />}
      <SponsorBanner placement="trail-banner" />
    </Page>
  );
}
