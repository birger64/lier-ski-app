# Oppdater Lier Ski i butikkene

Bruk eksisterende oppføringer i App Store Connect og Google Play Console. Alle trinn frem til opplasting kan utføres lokalt. Kommandoen for klargjøring publiserer ingenting.

| Plattform | Eksisterende app | ID | Første planlagte bygg |
| --- | --- | --- | --- |
| iOS | [Lier-Ski](https://apps.apple.com/no/app/lier-ski/id490388582) | `com.ovensen.lierski` | 4.0.0 (14) |
| Android | [lier-ski.com](https://play.google.com/store/apps/details?id=com.ovensen.lierski2) | `com.ovensen.lierski2` | 4.0.0 (14) |

## Før du bygger

1. Kontroller `version`, `ios.buildNumber` og `android.versionCode` i `app.config.js`. Kontroller også tidligere opplastinger i TestFlight og alle testspor i Play Console. Velg en ledig iOS-byggversjon og en Android-kode høyere enn alle tidligere brukte koder. Det gamle Android-prosjektet brukte 13.
2. Kontroller at Firebase-filene ligger lokalt i `firebase/` som beskrevet i README. Produksjon bruker de eksisterende registreringene og GA4-egenskap 218074297.
3. Kjør kontrollene og lag en ny kopi fra prosjektroten.

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run production:prepare
```

Bruk mappen som kommandoen skriver ut. Den inneholder et øyeblikksbilde av arbeidsfilene, også endringer som ikke er sjekket inn. Kjør klargjøringen på nytt etter kodeendringer. Hold utviklingsprosjektene i roten adskilt fra produksjon. Ikke kjør produksjons-prebuild direkte i roten.

## iOS

Kjør `pod install --repo-update` i produksjonskopiens `ios/` og åpne `LierSki.xcworkspace` i Xcode. Kontroller at riktig team (`6DHWAYNAB8`), app-ID og versjon er valgt. Velg en generell iOS-enhet og **Product → Archive**. Kontroller arkivet i Organizer før en eventuell opplasting til TestFlight.

## Android

Åpne produksjonskopiens `android/` i Android Studio. Velg JDK 17 som Gradle JDK. På denne Macen ligger det en lokal kopi i `.production/jdk17/Contents/Home` under prosjektroten.

Kontroller SHA-256 for sertifikatet med alias `lierski` mot opplastingssertifikatet under **App integrity** i Play Console. Kjør fra prosjektroten med JDK 17. Skriv passordet i ledeteksten.

```sh
"$JAVA_HOME/bin/keytool" -list -v -keystore signing/keystore/lierski -alias lierski
```

Hvis Play App Signing er aktivert, kan sertifikatet Google bruker til å signere de distribuerte appene være et annet enn opplastingssertifikatet. Avklar avvik før signering.

Velg **Build → Generate Signed Bundle / APK → Android App Bundle**, deretter **release**. Velg `signing/keystore/lierski` i det opprinnelige prosjektet og alias `lierski`. Passord legges inn i Android Studio. Den krypterte PEPK-filen brukes ikke til vanlig signering. Uten valg av nøkkel produserer Gradle et usignert release-bygg.

## Før distribusjon

- Følg [prosjektplanen](PROJECT-PLAN.md) for SDK-oppgradering og avhengigheter.
- Test oppgradering fra butikkversjonene på fysiske enheter via TestFlight og intern testing. Kontroller kart, bilder, vær, løypestatus, oppdatering, frakoblet bruk og stor tekst.
- Åpne «Om appen» og trykk «Tilbake» minst tre ganger på rad fra hver fane i TestFlight. Kontroller at ett trykk alltid tar deg tilbake til samme fane.
- Test begge samtykkevalg og endring under Om appen. Bekreft skjermhendelser i Firebase DebugView med samtykke og at nye hendelser stopper etter tilbaketrekking.
- Kontroller personvernerklæring, annonser, butikkopplysninger, skjermbilder og versjonsnotater før innsending.
