# Accepted direction and next work

## Scope

Lier-ski is a focused app for a small curated set of sites in Lier. A future Preppa app will cover a wider area and receive more investment. Reuse practical API/GPX code when appropriate, without expanding Lier-ski into that future product.

## Accepted choices

- React Native + Expo + TypeScript; native MapLibre on iOS/Android.
- Kartverket basemap, replaceable independently of GPX geometry.
- One blue light appearance; accessibility and large text still matter.
- Backend channel `lier-ski` determines membership, order, and effective feature visibility.
- Weather/webcam locations and independent preparation areas have separate roles. Trail areas include site 14 (Øverskogen) and site 15 (Eiksetra/Finnemarka); do not hard-code these in production navigation.
- API-authored length is authoritative. Current Tverråsrunden GPX includes extra sections; more precise files will be supplied later.

## First complete flow

1. Add Expo Router and channel-based site loading: `GET /api/channels/lier-ski/sites`.
2. Separate weather/camera locations from trail areas using returned `show*` flags and order.
3. Load trail status/news using the site's returned `prepSiteId`: `/api/PrepLog/{id}` and `/api/PrepNews/{id}`.
4. Load stage details and use `gpxPath` for maps; handle missing geometry without errors.
5. Cache last successful configuration, status, and GPX with visible freshness. A successful empty configuration is authoritative and must not revive removed entries.
6. Test on physical iPhone and Android emulator; verify on physical Android before release.

The channel, grooming, detail, GPX and cache steps are implemented. Browser checks cover both published areas, unavailable geometry, cached GPX and an authoritative empty channel.

Sponsor banners use the channel ads endpoint with `home-banner` above webcams, `weather-banner` above weather stations and `trail-banner` below the area selector. Label banners “Annonse” and hide empty placements. No personal ad tracking.

## Following work

- Weather/history: `/api/WeatherData/{siteId}?hours=48`; distinguish old readings from current conditions.
- Webcam images: `/api/WebCamPictures/{siteId}`; resolve hrefs against the configured origin.
- Snow history: confirm the deployed contract; older API defaulted to site 2.
- Remember selected sites and ensure touch targets/large-text layouts remain usable outdoors.

## Before release

Upgrade SDK/toolchain, review dependency findings, verify deployed API contracts, test offline/error states and accessibility, preserve existing store identifiers/signing, and complete privacy/store declarations. No publication or production backend/database changes are part of repository setup.
