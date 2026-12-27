import { Stack, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import { AreaGate } from '../../../../../src/AreaGate';
import { type Site } from '../../../../../src/data';
import StageMap from '../../../../../src/StageMap';
import { Freshness, Heading, Page, s } from '../../../../../src/ui';
import { useStageDetail } from '../../../../../src/preparation';

function StageDetail({ area, stage }: { area: Site; stage: string }) {
  const resource = useStageDetail(stage);
  const detail = resource.data;
  if (
    !/^[1-9]\d*$/.test(stage) ||
    (detail && (String(detail.id) !== stage || detail.siteId !== area.prepSiteId))
  ) {
    return (
      <Page>
        <Text style={s.body}>Denne løypa er ikke tilgjengelig i området.</Text>
      </Page>
    );
  }
  return (
    <Page>
      <Stack.Screen options={{ title: area.name }} />
      {detail && (
        <>
          <Heading>{detail.strekning}</Heading>
          {detail.distance > 0 && <Text style={s.name}>{detail.distance.toLocaleString('nb-NO')} km</Text>}
          {detail.elevationGain > 0 && <Text style={s.body}>Stigning {detail.elevationGain} m</Text>}
        </>
      )}
      <Freshness resource={resource} />
      {detail &&
        (detail.gpxPath?.trim() ? (
          <StageMap detail={detail} />
        ) : (
          <Text style={s.meta}>Kartspor er ikke tilgjengelig for denne løypa.</Text>
        ))}
    </Page>
  );
}
export default function StageRoute() {
  const { stage } = useLocalSearchParams<{ stage: string }>();
  return <AreaGate>{(area) => <StageDetail area={area} stage={stage} />}</AreaGate>;
}
