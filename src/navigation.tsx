import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from 'react-native';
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
              onPress={() => router.push('/om')}
            >
              <Ionicons name="information-circle-outline" size={24} color={colors.onPrimary} />
            </Pressable>
          ),
        }}
      />
    </Stack>
  );
}
