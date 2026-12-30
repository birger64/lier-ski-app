import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathname } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { Alert, NativeModules, Platform, Switch, Text, View } from 'react-native';
import { analyticsScreen } from './analyticsScreens';
import { s } from './ui';

const key = 'lier:analytics-consent';
const explanation = 'Med ditt samtykke bruker vi Google Analytics for å se hvor mange som bruker appen og hvilke funksjoner som er mest populære. Google mottar bruksdata, enhetsinformasjon og en appidentifikator.';
const consentMessage = `${explanation}\n\nDu kan når som helst endre valget under «Om appen».`;
const Consent = createContext<{ enabled: boolean; busy: boolean; change: (value: boolean) => void } | null>(null);

// Development binaries and the browser have no native Firebase registration.
const available = Platform.OS !== 'web' && !!NativeModules.RNFBAnalyticsModule;

async function collect(value: boolean) {
  const sdk = await import('@react-native-firebase/analytics');
  await sdk.setAnalyticsCollectionEnabled(sdk.getAnalytics(), value);
}

export function AnalyticsProvider({ children }: PropsWithChildren) {
  const path = usePathname();
  const [enabled, setEnabled] = useState<boolean>();
  const [busy, setBusy] = useState(false);
  const prompted = useRef(false);
  const change = useCallback(async (value: boolean) => {
    if (!available) return;
    setBusy(true);
    try {
      await collect(value);
      setEnabled(value);
      await AsyncStorage.setItem(key, String(value));
    } catch {
      Alert.alert('Kunne ikke lagre valget', 'Prøv igjen under «Om appen».');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!available) return;
    let active = true;
    AsyncStorage.getItem(key).then(async (saved) => {
      if (!active) return;
      await collect(saved === 'true');
      if (!active) return;
      setEnabled(saved === 'true');
      if (saved === null && !prompted.current) {
        prompted.current = true;
        Alert.alert('Vil du hjelpe oss å forbedre Lier-ski?', consentMessage, [
          { text: 'Nei takk', onPress: () => change(false) },
          { text: 'Ja, gjerne', onPress: () => change(true) },
        ]);
      }
    }).catch(() => {
      if (active) setEnabled(false);
    });
    return () => { active = false; };
  }, [change]);

  useEffect(() => {
    const screen = analyticsScreen(path);
    if (!enabled || !screen) return;
    void import('@react-native-firebase/analytics')
      .then((sdk) => sdk.logEvent(sdk.getAnalytics(), 'screen_view', {
        screen_name: screen,
        screen_class: screen,
      }))
      .catch(() => undefined);
  }, [enabled, path]);

  return (
    <Consent.Provider value={enabled === undefined ? null : { enabled, busy, change }}>
      {children}
    </Consent.Provider>
  );
}

export function AnalyticsSetting() {
  const consent = useContext(Consent);
  if (!consent) return null;
  return (
    <View style={s.row}>
      <Text style={s.name}>Del bruksstatistikk</Text>
      <Text style={s.body}>{explanation}</Text>
      <Switch
        accessibilityLabel="Del bruksstatistikk med Google Analytics"
        disabled={consent.busy}
        value={consent.enabled}
        onValueChange={consent.change}
      />
    </View>
  );
}
