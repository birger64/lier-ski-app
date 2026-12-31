# Lier-ski

New shared iOS/Android app for the curated Lier-ski sites, backed by Preppa.

## Current state

The three tabs show channel-enabled webcams, weather measurements and trail reports. Tap a camera for the full image or a weather station for measurement history and a forecast card. Tap the card to open the next 24 hours in Oslo time. Preppa supplies MET forecasts via `/api/WeatherForecast/{siteId}`. A 204 response hides the card. [MET weather icons](https://github.com/metno/weathericons) and their MIT license are stored in `assets/met`. Each tab keeps its navigation stack. A fresh launch opens the most recently used tab, defaulting to Webkamera.

Channel membership, trail data and parsed GPX geometry are saved after successful requests. On connection failures the app labels saved data with its fetch time. Empty successful responses replace previous entries. Background map tiles require a network connection.

When the app becomes active, mounted data sources refresh if their last successful fetch was at least ten minutes ago. Pull down at the top of a data page to refresh it immediately. The browser and screen reader users also get an “Oppdater” button. The full-screen camera gallery refreshes on activation and keeps horizontal paging.

## Development

In debug mode (`__DEV__`), the app adds Vestmarka (site 9) to Løypeområder for testing live trail reports. The cached channel list and release builds use only the areas supplied by the channel.

```sh
npm ci
npm start
```

For a browser preview open the localhost address printed by Expo, or use `npm run web`.

MapLibre requires a custom development build; Expo Go is insufficient:

```sh
npm run ios -- --device
npm run android
```

For Android builds on this Mac, point `JAVA_HOME` to a JDK 17 installation and `ANDROID_HOME` to `$HOME/Library/Android/sdk`. The JDK 25 bundled with Android Studio failed with this project’s Gradle version.

### Simulator and emulator

Run one of these from the project root. Each command can start Metro. If Metro is already running for this project, add `--no-bundler` to reuse it.

```sh
# Xcode Simulator
npm run ios -- --device "iPhone 17"

# Android Studio emulator, with JDK 17 configured for a fresh build
export ANDROID_HOME="$HOME/Library/Android/sdk"
npm run android -- --device Medium_Phone_API_37.0
```

For JS-only changes, an existing compatible Android debug APK can skip the Gradle build. With `ANDROID_HOME` set, run

```sh
npm run android -- --device Medium_Phone_API_37.0 --binary android/app/build/outputs/apk/debug/app-debug.apk
```

List available devices with `xcrun simctl list devices available` or `"$ANDROID_HOME/emulator/emulator" -list-avds`. Once the development builds are installed, run `npm start` and press `i` or `a` to open them again.

To check refresh behavior, pull down on Løypeområder and verify the “Hentet” time changes. Switch away and back within ten minutes and verify it stays unchanged. Return again after ten minutes since the fetch and verify it updates automatically.

For the existing physical iPhone, select its device identifier explicitly if needed. Configure Apple Development signing in Xcode for this repository's new development bundle ID. Generated native projects and signing credentials are not copied from the prototype.

The development identity is `com.ovensen.lierski.development` on both platforms and the display name is “Lier Ski Utvikling”. Existing published apps and the old map prototype have different identities.

The Mac and phone must share a reachable network; allow Local Network access on iOS. Keep Metro running. If automatic discovery finds no servers, enter the Mac's current LAN address and port manually (for example `http://<mac-ip>:8081`). `localhost` on the phone points to the phone, not the Mac. A restart stops Metro. Stop any old prototype server occupying the same port, or select another port explicitly with `npm start -- --port 8082`.

Preppa currently supplies no browser CORS header. `metro.config.js` contains a local GET-only proxy allowlisted for the channel, grooming, stage and GPX paths. Native apps call Preppa directly. Expand the proxy deliberately as the app gains API calls; it is not included in a static web export.

## Checks

```sh
npm run typecheck
npm run lint
npm test
```

Tests use the real GPX snapshot under `tests/fixtures`; the app fetches live data.

The inherited Expo SDK 54 / React Native 0.81 toolchain was used for compatibility with the original Mac setup. Upgrade to a supported current SDK before production and retest maps on both platforms. The older SDK has unresolved transitive dependency audit findings; do not use forced upgrades blindly.

## Production builds

Run `npm run production:prepare` from this checkout. It creates a fresh, Git-ignored copy under `.production/` for Xcode and Android Studio. It leaves the development projects and signing files untouched. Follow [the release checklist](docs/RELEASE.md) before signing or uploading.

## Firebase Analytics

The existing iOS and Android app registrations belong to Firebase project `lier-ski-web-and-apps` (118501353839). Its [Google Analytics link](https://analytics.google.com/analytics/web/#/a11333632p218074297/admin/firebaselinking) points to **Lier-Ski Web and Apps**, GA4 property **218074297**. The property link is managed in Analytics Admin. Production configuration validates both Firebase app IDs locally.

Development builds and web previews omit native Analytics. On a fresh checkout, copy the existing iPhone project's `GoogleService-Info.plist` and Android project's `app/google-services.json` into the local `firebase/` directory. Both files are Git-ignored. The preparation command copies both into the isolated production workspace.

Analytics collection defaults to off. The first production launch asks for consent, which can be changed under **Om appen**. Screen events use fixed names without URLs, station names or route IDs. Automatic screen reporting and advertising ID collection are disabled. Before publishing, verify the consent flow and both app streams in GA4 DebugView, and review the store privacy disclosures.
