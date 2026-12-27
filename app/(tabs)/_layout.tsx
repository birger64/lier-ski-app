import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { rememberTab } from '../../src/navigation';
import { colors } from '../../src/theme';

export default function TabLayout() {
  const path = usePathname();
  useEffect(() => {
    if (path.startsWith('/kamera')) rememberTab('/kamera');
    if (path.startsWith('/vaer')) rememberTab('/vaer');
    if (path === '/loyper' || path.startsWith('/area/')) rememberTab('/loyper');
  }, [path]);
  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tabs.Screen
        name="kamera"
        options={{ title: 'Webkamera', tabBarIcon: (props) => <Ionicons name="camera-outline" {...props} /> }}
      />
      <Tabs.Screen
        name="vaer"
        options={{ title: 'Vær', tabBarIcon: (props) => <Ionicons name="thermometer-outline" {...props} /> }}
      />
      <Tabs.Screen
        name="(trails)"
        options={{
          title: 'Løypestatus',
          tabBarIcon: (props) => <Ionicons name="trail-sign-outline" {...props} />,
        }}
      />
    </Tabs>
  );
}
