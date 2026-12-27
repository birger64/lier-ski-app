import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChannelProvider } from '../src/channel';
import { headerOptions } from '../src/navigation';

export default function Layout() {
  return (
    <ChannelProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="om" options={{ ...headerOptions, headerShown: true, title: 'Om appen' }} />
      </Stack>
    </ChannelProvider>
  );
}
