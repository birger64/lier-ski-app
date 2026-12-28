import { AnalyticsProvider } from '../src/Analytics';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChannelProvider } from '../src/channel';
import { headerOptions } from '../src/navigation';

export default function Layout() {
  return (
    <ChannelProvider>
      <AnalyticsProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="om" options={{ ...headerOptions, headerShown: true, title: 'Om appen' }} />
        </Stack>
      </AnalyticsProvider>
    </ChannelProvider>
  );
}
