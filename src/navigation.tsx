import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text } from 'react-native';
import { colors } from './theme';

export const tabPaths = ['/kamera', '/vaer', '/loyper'] as const;
export type TabPath = (typeof tabPaths)[number];
const key = 'lier:last-tab';
export async function initialTab(): Promise<TabPath> {
  const saved = await AsyncStorage.getItem(key).catch(() => null);
  return tabPaths.find((tab) => tab === saved) ?? '/kamera';
}
export function rememberTab(tab: TabPath) {
  void AsyncStorage.setItem(key, tab).catch(() => undefined);
}
export const headerOptions = {
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: colors.onPrimary,
  headerBackTitle: 'Tilbake',
  contentStyle: { backgroundColor: colors.background },
};
export function AboutBackButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Tilbake"
      style={{ minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center' }}
      onPress={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/');
      }}
    >
      <Ionicons name="chevron-back" size={24} color={colors.onPrimary} />
      <Text style={{ color: colors.onPrimary, fontSize: 17 }}>Tilbake</Text>
    </Pressable>
  );
}

export function SectionStack({ title, home = 'index' }: { title: string; home?: string }) {
  return (
    <Stack screenOptions={{ ...headerOptions, title }}>
      <Stack.Screen
        name={home}
        options={{
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Om appen"
              style={{ padding: 10 }}
              onPress={() => router.navigate('/om')}
            >
              <Ionicons name="information-circle-outline" size={24} color={colors.onPrimary} />
            </Pressable>
          ),
        }}
      />
    </Stack>
  );
}
