import { Stack } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { TrailStatusList } from '../../../../../src/TrailStatusList';
import { AreaGate } from '../../../../../src/AreaGate';
import { areaStages, displayDate, type Site } from '../../../../../src/data';
import { Action, Freshness, Heading, Page, s } from '../../../../../src/ui';
import { useAreaData } from '../../../../../src/preparation';

function Area({ area }: { area: Site }) {
  const { logs, news, catalogue } = useAreaData(area);
  const stages = areaStages(catalogue.data ?? [], area);
  const [count, setCount] = useState(1);
  return (
    <Page>
      <Stack.Screen options={{ title: area.name }} />
      <Heading>Løypestatus</Heading>
      <Freshness resource={logs} />
      <TrailStatusList areaId={area.id} stages={stages} logs={logs.data} failed={logs.failed} />
      {catalogue.data && !stages.length && <Text style={s.body}>Ingen løyper er publisert.</Text>}
      <Freshness resource={catalogue} />
      <Heading>Meldinger</Heading>
      {news.data?.slice(0, count).map((item) => (
        <View key={item.id} style={s.row}>
          <Text style={s.meta}>{displayDate(item.updateTime)}</Text>
          <Text style={s.body}>{item.latestNews.trim()}</Text>
        </View>
      ))}
      {news.data?.length === 0 && <Text style={s.body}>Ingen meldinger.</Text>}
      {(news.data?.length ?? 0) > count && (
        <Action label="Vis eldre meldinger" onPress={() => setCount((n) => n + 5)} />
      )}
      <Freshness resource={news} />
      <Action
        label="Oppdater løypeområdet"
        onPress={() => {
          news.retry();
          logs.retry();
          catalogue.retry();
        }}
      />
    </Page>
  );
}
export default function AreaRoute() {
  return <AreaGate>{(area) => <Area key={area.id} area={area} />}</AreaGate>;
}
