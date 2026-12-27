import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PropsWithChildren } from 'react';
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
export function Page({ children }: PropsWithChildren) {
  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      {children}
    </ScrollView>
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
