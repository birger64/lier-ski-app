import { Link, Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ZoomableCamera } from './ZoomableCamera';
import { useChannel } from './channel';
import { visibleStation, type Site } from './data';
import { humidity, measuredAt, temperature, useCamera, useWeather, type Picture } from './observations';
import { Action, Freshness, Page, s } from './ui';
import { colors } from './theme';

import Ionicons from '@expo/vector-icons/Ionicons';
import { SponsorBanner } from './SponsorBanner';
import { ObservationCard } from './ObservationCard';
import { SnowDepthSection } from './SnowDepthSection';
import { Forecast } from './Forecast';
import { WeatherChart } from './WeatherChart';

// The SnowDepths collection represents the single sensor at Martinsløkka.
const MARTINSLOKKA_SENSOR_SITE = 2;

type Feature = 'showWebcam' | 'showWeather';
function CameraImage({ url, name }: { url: string; name: string }) {
  const [error, setError] = useState(false);
  if (error) return <Action label="Bildet kunne ikke lastes. Prøv igjen" onPress={() => setError(false)} />;
  return (
    <Image
      accessibilityLabel={'Webkamera ved ' + name}
      source={{ uri: url }}
      resizeMode="cover"
      onError={() => setError(true)}
      style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 8 }}
    />
  );
}
function CameraRow({ site }: { site: Site }) {
  const data = useCamera(site.id);
  const photo = data.data?.[0];
  return (
    <ObservationCard timestamp={photo?.modifiedDate}>
      <Text style={s.name}>{site.name}</Text>
      {photo && (
        <>
          <Link href={`/kamera/${site.id}`} asChild>
            <Pressable accessibilityLabel={'Åpne bilder fra ' + site.name}>
              <CameraImage key={photo.href} url={photo.href} name={site.name} />
            </Pressable>
          </Link>
          <Text style={s.meta}>Bildet er fra {measuredAt(photo.modifiedDate)}</Text>
        </>
      )}
      {data.data?.length === 0 && <Text style={s.meta}>Ingen kamerabilder.</Text>}
      {(!data.data || data.cached) && <Freshness resource={data} />}
    </ObservationCard>
  );
}
function WeatherRow({ site }: { site: Site }) {
  const data = useWeather(site.id);
  const row = data.data?.[0];
  return (
    <ObservationCard timestamp={row?.time}>
      <Link href={`/vaer/${site.id}`} asChild>
        <Pressable
          accessibilityHint="Åpner målehistorikk og værvarsel"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
        >
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={[s.name, { fontSize: 22 }]}>{site.name}</Text>
            {row && (
              <>
                <Text
                  style={{
                    fontSize: 34,
                    fontWeight: '700',
                    fontVariant: ['tabular-nums'],
                    color:
                      row.temperature == null || row.temperature === 0
                        ? colors.text
                        : row.temperature > 0
                          ? colors.warm
                          : colors.cold,
                  }}
                >
                  {temperature(row)}
                </Text>
                <Text style={s.body}>{humidity(row)}</Text>
                <Text style={s.meta}>Målt {measuredAt(row.time)}</Text>
              </>
            )}
            {data.data?.length === 0 && <Text style={s.meta}>Ingen målinger.</Text>}
          </View>
          <Ionicons name="chevron-forward" size={23} color={colors.muted} accessible={false} />
        </Pressable>
      </Link>
      {(!data.data || data.cached) && <Freshness resource={data} />}
    </ObservationCard>
  );
}
export function Stations({ feature }: { feature: Feature }) {
  const channel = useChannel();
  const sites = (channel.data ?? [])
    .filter((site) => site[feature])
    .sort((a, b) => a.displayOrder - b.displayOrder);
  return (
    <Page>
      <SponsorBanner placement={feature === 'showWebcam' ? 'home-banner' : 'weather-banner'} />
      {sites.map((site) =>
        feature === 'showWebcam' ? (
          <CameraRow key={site.id} site={site} />
        ) : (
          <WeatherRow key={site.id} site={site} />
        ),
      )}
      {feature === 'showWeather' && sites.some((site) => site.id === MARTINSLOKKA_SENSOR_SITE) && (
        <SnowDepthSection />
      )}
      {channel.data && !sites.length && (
        <Text style={s.body}>
          {feature === 'showWebcam' ? 'Ingen webkameraer er publisert.' : 'Ingen værstasjoner er publisert.'}
        </Text>
      )}
      {(!channel.data || channel.cached) && <Freshness resource={channel} />}
    </Page>
  );
}
function FullCamera({ site }: { site: Site }) {
  const resource = useCamera(site.id);
  return (
    <SafeAreaView edges={['left', 'right']} style={[s.page, { padding: 12, gap: 8 }]}>
      {!!resource.data?.length && <CameraGallery key={resource.data.length} name={site.name} photos={resource.data.slice(0, 10)} />}
      {resource.data?.length === 0 && <Text style={s.body}>Ingen kamerabilder.</Text>}
      {(!resource.data || resource.cached) && <Freshness resource={resource} />}
    </SafeAreaView>
  );
}

function CameraGallery({ name, photos }: { name: string; photos: Picture[] }) {
  const pager = useRef<ScrollView>(null);
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const { width, height } = frame;
  const [lockedPhoto, setLockedPhoto] = useState<string>();
  const [index, setIndex] = useState(0);
  const photo = photos[index];
  const locked = lockedPhoto === photo.href;

  function arrow(step: -1 | 1) {
    const target = index + step;
    const disabled = !photos[target] || !width;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={step < 0 ? 'Nyere bilde' : 'Eldre bilde'}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => {
          setLockedPhoto(undefined);
          pager.current?.scrollTo({ x: target * width, animated: true });
        }}
        style={({ pressed }) => [
          gallery.arrow,
          { backgroundColor: disabled ? colors.subtle : pressed ? colors.primary : colors.accent },
        ]}
      >
        <Ionicons
          name={step < 0 ? 'chevron-back' : 'chevron-forward'}
          size={28}
          color={disabled ? colors.muted : colors.onPrimary}
          accessible={false}
        />
      </Pressable>
    );
  }

  return (
    <>
      <View style={{ flex: 1 }} onLayout={({ nativeEvent: { layout } }) => {
        if (width !== layout.width || height !== layout.height) {
          setLockedPhoto(undefined);
          setFrame({ width: layout.width, height: layout.height });
        }
      }}>
        {width > 0 && height > 0 && (
          <ScrollView
            key={width}
            ref={pager}
            scrollEnabled={!locked}
            pinchGestureEnabled={false}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onContentSizeChange={() => pager.current?.scrollTo({ x: index * width, animated: false })}
            onScroll={({ nativeEvent }) => {
              const page = Math.round(nativeEvent.contentOffset.x / width);
              if (photos[page]) setIndex(page);
            }}
          >
            {photos.map((item, position) => (
              <View
                key={item.href}
                style={{ width, height: '100%', justifyContent: 'center' }}
                aria-hidden={position !== index}
              >
                {Math.abs(position - index) <= 1 && (
                  <ZoomableCamera
                    key={height}
                    active={position === index}
                    url={item.href}
                    name={name}
                    frame={frame}
                    onLock={(value) => {
                      if (position === index) setLockedPhoto(value ? item.href : undefined);
                    }}
                  />
                )}
              </View>
            ))}
          </ScrollView>
        )}
      </View>
      <View style={gallery.controls}>
        {photos.length > 1 && arrow(-1)}
        <View style={{ flex: 1, gap: 4 }} accessibilityLiveRegion="polite" accessible>
          <Text style={[s.name, gallery.center]}>Bilde {index + 1} av {photos.length}</Text>
          <Text style={[s.meta, gallery.center]}>{measuredAt(photo.modifiedDate)}</Text>
        </View>
        {photos.length > 1 && arrow(1)}
      </View>
    </>
  );
}

const gallery = StyleSheet.create({
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  arrow: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
});

function History({ site }: { site: Site }) {
  const resource = useWeather(site.id);
  return (
    <Page refresh={[resource.retry]}>
      <SponsorBanner placement="weather-banner" />
      {resource.data && <WeatherChart readings={resource.data} />}
      <Freshness resource={resource} />
      <Forecast site={site} />
    </Page>
  );
}
export function StationDetail({ feature, forecast }: { feature: Feature; forecast?: boolean }) {
  const channel = useChannel();
  const { site: id } = useLocalSearchParams<{ site: string }>();
  const site = visibleStation(channel.data ?? [], id, feature);
  if (!site)
    return (
      <Page>
        {channel.data ? (
          <Text style={s.body}>Stedet er ikke tilgjengelig.</Text>
        ) : (
          <Freshness resource={channel} />
        )}
      </Page>
    );
  if (forecast && feature === 'showWeather') return <Forecast site={site} expanded />;
  return (
    <>
      <Stack.Screen options={{ title: site.name }} />
      {feature === 'showWebcam' ? <FullCamera key={site.id} site={site} /> : <History site={site} />}
    </>
  );
}
