import { AnalyticsSetting } from '../src/Analytics';
import { Alert, Linking, Pressable, Text } from 'react-native';
import { Heading, Page, s } from '../src/ui';

const email = 'birger@ovensen.com';

export default function About() {
  return (
    <Page refresh={false}>
      <Heading>Lier Ski</Heading>
      <Text style={s.body}>Webkamera, værmålinger og løypestatus for Lier.</Text>
      <Text style={s.body}>
        Løypestatus er hentet fra preppa.net. Bakgrunnskartet leveres av Kartverket.
      </Text>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Utvikling: Birger Øvensen"
        accessibilityHint={`Send e-post til ${email}`}
        style={[s.button, { paddingHorizontal: 0 }]}
        onPress={() =>
          Linking.openURL(`mailto:${email}`).catch(() =>
            Alert.alert('Kunne ikke åpne e-postappen', `Send e-post til ${email}.`),
          )
        }
      >
        <Text style={s.body}>
          Utvikling: <Text style={[s.action, { textDecorationLine: 'underline' }]}>Birger Øvensen</Text>
        </Text>
      </Pressable>
      <AnalyticsSetting />
      <Text style={s.meta}>
        © preppa.net / Birger Øvensen. Alle rettigheter forbeholdt. Kopiering og viderebruk av innhold
        er ikke tillatt uten samtykke.
      </Text>
    </Page>
  );
}
