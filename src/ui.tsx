import { AccessibilityInfo, Platform, RefreshControl, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEffect, useState, type PropsWithChildren } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChannel } from './channel';
import { PageRefresh, type Refresh } from './useResource';
import { colors } from './theme';

export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, gap: 10, width: '100%', maxWidth: 800, alignSelf: 'center', paddingBottom: 48 },
  title: { color: colors.primary, fontSize: 28, fontWeight: '700', marginTop: 12 },
  row: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 15,
    gap: 5,
  },
  name: { color: colors.text, fontSize: 18, fontWeight: '700' },
  body: { color: colors.text, fontSize: 16 },
  meta: { color: colors.muted, fontSize: 14 },
  action: { color: colors.accent, fontSize: 16, fontWeight: '600' },
  button: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
});
export function Page({
  children,
  refresh = [],
}: PropsWithChildren<{ refresh?: Refresh[] | false }>) {
  const channel = useChannel();
  const { left, right } = useSafeAreaInsets();
  // Rows and maps own their requests. Screen-level requests come from the route.
  const [nested] = useState(() => new Set<Refresh>());
  const [refreshing, setRefreshing] = useState(false);

  const [screenReader, setScreenReader] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    void AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader);
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => subscription.remove();
  }, []);

  async function onRefresh() {
    if (!refresh || refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([channel.retry, ...refresh, ...nested].map((reload) => reload()));
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <PageRefresh.Provider value={nested}>
      <ScrollView
        style={[s.page, { marginLeft: left, marginRight: right }]}
        contentContainerStyle={s.content}
        refreshControl={refresh && Platform.OS !== 'web' ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        ) : undefined}
      >
        {children}
        {refresh && (Platform.OS === 'web' || screenReader) && (
          <Action label={refreshing ? 'Oppdaterer …' : 'Oppdater'} onPress={onRefresh} />
        )}
      </ScrollView>
    </PageRefresh.Provider>
  );
}
export function Heading({ children }: PropsWithChildren) {
  return (
    <Text accessibilityRole="header" style={s.title}>
      {children}
    </Text>
  );
}
export function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" style={s.button} onPress={onPress}>
      <Text style={s.action}>{label}</Text>
    </Pressable>
  );
}
type LoadState = { time?: string; cached?: boolean; failed?: boolean; retry: () => void };
export function Freshness({ resource }: { resource: LoadState }) {
  if (!resource.time && !resource.failed) return <Text style={s.meta}>Henter data …</Text>;
  return (
    <View>
      <Text style={s.meta}>
        {resource.failed
          ? 'Kunne ikke hente data.'
          : (resource.cached ? 'Viser lagrede data fra ' : 'Hentet ') +
            new Date(resource.time!).toLocaleString('nb-NO')}
      </Text>
      {(resource.cached || resource.failed) && <Action label="Prøv igjen" onPress={resource.retry} />}
    </View>
  );
}
