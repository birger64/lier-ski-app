import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Image, Linking, Platform, Pressable, Text } from 'react-native';
import { appConfig } from './config';
import { s } from './ui';

type Placement = 'home-banner' | 'weather-banner' | 'trail-banner';
type Banner = {
  imageUrl: string;
  targetUrl: string;
  altText: string;
  width: number;
  height: number;
};

async function fetchBanner(placement: Placement, signal: AbortSignal): Promise<Banner | undefined> {
  const origin = Platform.OS === 'web' ? '/preppa' : appConfig.apiOrigin;
  const path = `/api/channels/${appConfig.channelKey}/ads?placement=${placement}`;
  const response = await fetch(origin + path, { signal });
  if (!response.ok) return;
  const rows = await response.json();
  const ad = Array.isArray(rows) ? rows[0] : undefined;
  if (
    !ad ||
    !Number.isInteger(ad.width) || ad.width <= 0 ||
    !Number.isInteger(ad.height) || ad.height <= 0 ||
    typeof ad.altText !== 'string' || !ad.altText.trim() ||
    new URL(ad.imageUrl).origin !== appConfig.apiOrigin ||
    new URL(ad.targetUrl).protocol !== 'https:'
  ) return;
  return ad;
}

export function SponsorBanner({ placement }: { placement: Placement }) {
  const [banner, setBanner] = useState<Banner>();
  // Ask Preppa for a fresh selection on each visit. Campaigns can expire between visits.
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      setBanner(undefined);
      fetchBanner(placement, controller.signal)
        .then((ad) => {
          if (!controller.signal.aborted) setBanner(ad);
        })
        .catch(() => undefined)
        .finally(() => clearTimeout(timer));
      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }, [placement]),
  );

  if (!banner) return null;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Annonse fra ${banner.altText}`}
      accessibilityHint="Åpner annonsørens nettside"
      onPress={() => Linking.openURL(banner.targetUrl).catch(() => Alert.alert('Kunne ikke åpne nettsiden.'))}
      style={{ gap: 4 }}
    >
      <Text style={s.meta}>Annonse</Text>
      <Image
        source={{ uri: banner.imageUrl }}
        style={{ width: '100%', aspectRatio: banner.width / banner.height, borderRadius: 12 }}
        resizeMode="contain"
        onError={() => setBanner(undefined)}
      />
    </Pressable>
  );
}
