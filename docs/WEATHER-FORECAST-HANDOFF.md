# Handover til Preppa.net – værvarsel for Lier-ski

## Oppdrag

Implementer et offentlig, skrivebeskyttet endepunkt i Preppa.net som gir Lier-ski timevarsel for en valgt værstasjon. Preppa slår opp stasjonens faste koordinater og henter [Locationforecast 2.0](https://api.met.no/weatherapi/locationforecast/2.0/documentation) fra Meteorologisk institutt (MET). Alle brukere deler samme mellomlagrede varsel for et gitt punkt.

Lever databaseendring, modell og mapping, MET-klient, mellomlagring, endepunkt, automatiserte tester og oppdatert API-dokumentasjon i backend-repoet. Les lokale instruksjoner først. Kontroller faktisk gren, ASP.NET Core-versjon, EF-oppsett, SQL Server-skjema og migreringspraksis før du endrer noe. Dette er et forslag til kontrakt for ny funksjonalitet. Avklar eventuelle avvik i leveransen før mobilappen kobles på.

Hold eksisterende målinger, kanalrespons og mobilkode uendret. Ingen ny administrasjonsside, bakgrunnsjobb, produksjonsmigrering eller publisering i denne oppgaven.

## 1. Lagre stasjonens posisjon

Legg til følgende valgfrie felt på eksisterende `dbo.Site` og tilsvarende egenskaper i EF. Gjenbruk likeverdige felt hvis de allerede finnes. Kontroller at nye egenskaper ikke utilsiktet eksponeres av eksisterende endepunkter.

| SQL-kolonne | SQL Server | C# | Betydning |
| --- | --- | --- | --- |
| Latitude | decimal(9,6) NULL | decimal? | Breddegrad i WGS84, fra −90 til 90 |
| Longitude | decimal(9,6) NULL | decimal? | Lengdegrad i WGS84, fra −180 til 180 |
| Altitude | int NULL | int? | Bakken ved stasjonen, i hele meter over havet |

Bruk prosjektets vanlige migrering eller versjonerte SQL-skript. Valider intervallene og krev at breddegrad og lengdegrad enten begge er satt eller begge er NULL. Behold NULL for ukjente verdier. Null meter er en gyldig høyde. MET bruker sin egen terrengmodell når høyden mangler. Registrer kjent bakkehøyde for bedre temperaturvarsel i kupert terreng.

Lag et separat, parameterisert eksempel for utfylling av verifiserte stasjonsdata. Kontroller ID og navn før oppdatering og sjekk at nøyaktig én rad ble endret. Ikke overskriv registrerte posisjoner automatisk. Koordinatene må innhentes fra stasjonseier eller en verifisert kartposisjon. Unngå eksempelkoordinater i migreringen.

Ved gjennomgangen viste [kanalens stedsoversikt](https://www.preppa.net/api/channels/lier-ski/sites) disse værstasjonene. Bruk oversikten som sjekkliste for dataregistrering. Kanalens gjeldende publiseringsregler avgjør tilgangen ved hvert kall.

| Site.Id | Navn |
| ---: | --- |
| 2 | Martinsløkka |
| 3 | Eiksetra |
| 5 | Storsteinsfjell |
| 6 | Tverken |
| 18 | Breilihytta |

## 2. Kontrakt mot mobilappen

```http
GET /api/WeatherForecast/{siteId}
```

Bruk samme stasjons-ID som `GET /api/WeatherData/{siteId}?hours=48`. Flere stasjoner kan dele `prepSiteId`, og enkelte mangler den. Løypeområdets ID skal derfor aldri brukes til oppslaget.

1. Valider positiv heltalls-ID. Klienten kan bare velge stasjon. Den skal ikke kunne styre MET-adresse eller koordinater.
2. Gjenbruk publiseringslogikken fra `GET /api/channels/lier-ski/sites`. Krev aktiv kanal, aktivt medlemskap, offentlig stasjon og effektiv `showWeather = true`. Avgrens første versjon til kanalnøkkelen `lier-ski` i backend-konfigurasjonen. Unngå hardkodede stasjonslister.
3. Sjekk publisering og koordinater før hvert oppslag i varselcachen. En avpublisert stasjon skal straks slutte å gi varsel selv om MET-data er lagret. Unngå offentlig mellomlagring av hele HTTP-svaret som omgår sjekken.
4. Returner en egen DTO i camelCase. Behold målinger og prognoser i separate endepunkter slik at målehistorikken virker ved MET-feil.

| HTTP | Betydning for appen |
| --- | --- |
| 200 | Brukbart varsel. Vis tidspunkt og merk eldre data når `isStale` er sann. |
| 204 | Synlig stasjon uten komplett koordinatpar. Tom respons, skjul varselet. |
| 400 | Ugyldig ID-format eller verdi. |
| 404 | Ukjent eller utilgjengelig stasjon. Samme svar for begge. |
| 503 | Ingen brukbar prognose ved leverandørfeil. Vis at varselet er midlertidig utilgjengelig. |

Bruk prosjektets vanlige feilformat. Unngå å videresende interne feilmeldinger eller METs responskropp. Send `Retry-After` ved kjent ventetid på 503.

### Eksempel på 200-svar

Fiktive data for et kall kl. 10.15 UTC. Eksempelet viser bare de to første radene.

```json
{
  "siteId": 3,
  "updatedAtUtc": "2026-12-29T09:50:00Z",
  "checkedAtUtc": "2026-12-29T10:05:00Z",
  "isStale": false,
  "hours": [
    {
      "timeUtc": "2026-12-29T11:00:00Z",
      "temperatureC": -2.1,
      "windSpeedMs": 2.4,
      "precipitationMm": 0.3,
      "symbolCode": "snow"
    },
    {
      "timeUtc": "2026-12-29T12:00:00Z",
      "temperatureC": -1.8,
      "windSpeedMs": 3.1,
      "precipitationMm": 0,
      "symbolCode": "partlycloudy_day"
    }
  ]
}
```

Alle tidspunkter er ISO 8601 i UTC med Z. Bruk serverens klokke ved hvert appkall. Start ved første hele UTC-time på eller etter nå og ta med punkter i de påfølgende 24 timene, eksklusiv sluttgrensen. Sorter stigende, én rad per tidspunkt, maksimalt 24 rader. Behold faktiske hull. Appen kan vise seks rader først og utvide til resten. Den konverterer til Europe/Oslo.

| DTO-felt | Kilde i [METs JSON-format](https://api.met.no/doc/ForecastJSON) |
| --- | --- |
| updatedAtUtc | `properties.meta.updated_at`, tidspunkt for prognosen |
| checkedAtUtc | Siste vellykkede kontroll hos MET, også ved 304 |
| isStale | Sann når en tidligere prognose brukes etter mislykket oppdatering |
| hours[] | `properties.timeseries[]`, filtrert som beskrevet over |
| timeUtc | `time` |
| temperatureC | `data.instant.details.air_temperature` i °C |
| windSpeedMs | `data.instant.details.wind_speed` i m/s |
| precipitationMm | `data.next_1_hours.details.precipitation_amount` i mm |
| symbolCode | `data.next_1_hours.summary.symbol_code`, behold hele koden |

Krev gyldig prognosetid og minst én rad med gyldig tidspunkt og temperatur. Vind, nedbør og symbol kan være JSON-null. Behold feltene i svaret. Temperatur og vind gjelder tidspunktet, mens nedbør og symbol gjelder timen som starter da. Manglende nedbør skal aldri bli 0. Ikke bruk seks- eller tolvtimersverdier som timesvarsel. Behold ukjente symbolkoder og ignorer ukjente JSON-felt.

## 3. Kall til MET

```http
GET https://api.met.no/weatherapi/locationforecast/2.0/compact?lat={lat}&lon={lon}&altitude={altitude}
```

- Bruk en navngitt eller typet klient via `IHttpClientFactory` dersom dette passer prosjektet. Bruk HTTPS, støtte for omdirigering og gzip, og en kort tidsgrense, eksempelvis fem sekunder.
- Send identifiserende `User-Agent` med applikasjonsnavn, versjon og reell kontaktadresse eller nettside med kontaktinformasjon. Konfigurer dette i Preppa. Kontroller verdien før aktivering. Ingen API-nøkkel trengs.
- Avkort hver koordinat mot null til maks fire desimaler, eksempelvis `decimal.Truncate(value * 10000m) / 10000m`. Formater med `CultureInfo.InvariantCulture` og `0.####`. Utelat hele parameteren `altitude` når høyden er NULL.
- Bruk [METs bruksvilkår](https://api.met.no/doc/TermsOfService) og [veiledning for HTTP-kall](https://api.met.no/doc/GettingStarted). Ikke videresend brukerens IP-adresse eller klienthoder.

## 4. Mellomlagring og feil

Hent ved behov. Lagre den validerte tidsserien før utsnittet på 24 timer beregnes. Bruk den normaliserte MET-forespørselen som nøkkel, inkludert høyde når den finnes. Sett `siteId` fra gjeldende oppslag først når DTO-en bygges. Da kan to stasjoner dele prognose uten å få hverandres ID.

1. Del cache og pågående oppslag per nøkkel. Bare ett samtidig kall skal gå til MET for samme punkt. Velg løsning etter antall serverinstanser. Ved flere instanser må også oppdateringslåsen og ventetiden deles.
2. Lagre `Last-Modified`, `Expires`, siste vellykkede kontroll og neste tillatte oppslag. Vent til det seneste av METs `Expires` og 30 minutter etter forrige forespørsel for disse norske stasjonene. Manuell oppdatering i appen skal respektere samme grense.
3. Ved neste tillatte oppslag sendes forrige `Last-Modified` uendret som `If-Modified-Since` når både verdi og tilhørende data finnes. Ved 304 behold prognosen og `updatedAtUtc`, oppdater kontrolltid og ventetid og sett `isStale` til false. Ved 200 valideres ny prognose før den erstatter den gamle. Logg varsel ved 203 og valider innholdet som ved 200.
4. Behold tidligere data utover neste oppdateringstid. Ved tidsavbrudd, 403, 429, 5xx, ugyldig JSON eller ubrukelig prognose foreslås en reservegrense på seks timer fra siste vellykkede kontroll. Returner 200 med `isStale: true` bare innenfor grensen og med gyldige kommende timer. Behold begge opprinnelige tidspunkter ved feil. Ellers returneres 503.
5. Husk ventetiden også ved feil uten lagrede data. Respekter lengre `Retry-After`, unngå umiddelbare automatiske gjentakelser og logg 403 som mulig identifikasjonsfeil. Hold samlet trafikk under 20 kall per sekund. Logg status, varighet og cachetreff uten å logge hele værsvaret.

## 5. Tester og overlevering

Bruk en falsk HTTP-klient og styrbar klokke i automatiserte tester. Ingen ordinære tester skal kontakte MET.

- [ ] Migrering bevarer eksisterende rader og API-svar. Ufullstendige koordinatpar og verdier utenfor intervallene avvises ved skriving.
- [ ] Ugyldig ID, skjult stasjon, deaktivert kanal og manglende koordinater gir avtalt status uten MET-kall. Test også avpublisering etter et cachetreff.
- [ ] Kontroller URL og User-Agent med norsk tallformat, negative koordinater, høyde 0 og ukjent høyde.
- [ ] Verifiser JSON-kontrakten, enheter, manglende timesnedbør, ukjente symboler, hel time, døgnskifte og rullerende 24-timersvindu ved cachetreff.
- [ ] Samtidige kall gir ett MET-kall. Test endret høyde, begge ventetidsgrenser, 304 og to stasjoner med samme punkt.
- [ ] Test 403, 429 med Retry-After, tidsavbrudd, ugyldig svar og utløpt reserve. Ingen feil skal overskrive en gyldig prognose.
- [ ] Dokumenter migrering, konfigurasjon, testkommandoer og resultater. Oppgi eventuelle avvik fra kontrakten og hvilke stasjoner som mangler data.

Etter lokal migrering kan endepunktet prøves mot en verifisert stasjon i testmiljøet. Sett `PREPPA_BASE_URL` og `SITE_ID` til lokale testverdier.

```sh
curl -i "${PREPPA_BASE_URL}/api/WeatherForecast/${SITE_ID}"
```

Gjenta kallet og bekreft cachetreff i serverloggen. Ved utrulling legges de valgfrie kolonnene inn før ny backend. Ved behov kan forrige backend tas i bruk igjen mens kolonnene og registrerte posisjoner beholdes.

### Til den som kobler på Lier-ski senere

Vis varselet separat fra stasjonens målinger. Krediter Meteorologisk institutt (MET Norway), lenk til [kilden](https://api.met.no/weatherapi/locationforecast/2.0/documentation) og [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), og opplys om bearbeiding som utvalg av timer og avrunding. Se [lisensvilkårene](https://api.met.no/doc/TermsOfService). Bruk symbolkode sammen med norsk tekst. Legg den nye GET-ruten til i utviklingsproxyen i `metro.config.js` ved implementering av nettleservisningen.
