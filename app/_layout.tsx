import { AnalyticsProvider } from '../src/Analytics';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChannelProvider } from '../src/channel';
import { Platform } from 'react-native';
import { AboutBackButton, headerOptions } from '../src/navigation';

export default function Layout() {
  return (
    <ChannelProvider>
      <AnalyticsProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen
            name="om"
            options={{
              ...headerOptions,
              headerShown: true,
              title: 'Om appen',
              ...(Platform.OS === 'ios' && {
                headerBackVisible: false,
                headerLeftBackgroundVisible: false,
                headerLeft: AboutBackButton,
              }),
            }}
          />
        </Stack>
      </AnalyticsProvider>
    </ChannelProvider>
  );
}
