import { Text } from 'react-native';
import { Heading, Page, s } from '../src/ui';
export default function About() {
  return (
    <Page>
      <Heading>Lier Ski</Heading>
      <Text style={s.body}>
        Webkamera, værmålinger og løypestatus for Lier. Data og løypespor kommer fra Preppa. Bakgrunnskartet
        leveres av Kartverket.
      </Text>
    </Page>
  );
}
