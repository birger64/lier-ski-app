# Lier-ski

New shared iOS/Android app for the curated Lier-ski sites, backed by Preppa.

## Current state

The three tabs show channel-enabled webcams, weather measurements and trail reports. Tap a camera for the full image or a weather station for measurement history. Each tab keeps its navigation stack. A fresh launch opens the most recently used tab, defaulting to Webkamera.

Channel membership, trail data and parsed GPX geometry are saved after successful requests. On connection failures the app labels saved data with its fetch time. Empty successful responses replace previous entries. Background map tiles require a network connection.

## Development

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

## Repository

This is an independent local Git repository. No remote is configured and no store release is configured. Preserve production identities when preparing eventual updates: iOS `com.ovensen.lierski`, Android `com.ovensen.lierski2`; verify these against the store records and signing credentials first.
