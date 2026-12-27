import { Stack, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import { AreaGate } from '../../../../../src/AreaGate';
import { type Site } from '../../../../../src/data';
import StageMap from '../../../../../src/StageMap';
import { Freshness, Heading, Page, s } from '../../../../../src/ui';
import { SkiStyles } from '../../../../../src/SkiStyles';
import { osloToday, trailStatus } from '../../../../../src/trailStatus';
import { usePrepLogs, useStageDetail } from '../../../../../src/preparation';

function StageDetail({ area, stage }: { area: Site; stage: string }) {
  const resource = useStageDetail(stage);
  const logs = usePrepLogs(area);
  const detail = resource.data;
  const log = logs.data?.find((entry) => entry.stageId === detail?.id);
  const description = log?.description?.trim();
  if (
    !/^[1-9]\d*$/.test(stage) ||
    (detail && (String(detail.id) !== stage || detail.siteId !== area.prepSiteId))
  ) {
    return (
      <Page refresh={[resource.retry, logs.retry]}>
        <Text style={s.body}>Denne løypa er ikke tilgjengelig i området.</Text>
      </Page>
    );
  }
  return (
    <Page refresh={[resource.retry, logs.retry]}>
      <Stack.Screen options={{ title: area.name }} />
      {detail && (
        <>
          <Heading>{detail.strekning}</Heading>
          <SkiStyles log={log} showLabels />
          {log && <Text style={s.body}>{trailStatus(log, osloToday()).text}</Text>}
          {!!description && <Text style={s.body}>{description}</Text>}
          {(logs.cached || logs.failed) && <Freshness resource={logs} />}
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
