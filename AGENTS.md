# Lier-ski mobile app

Read README.md and docs/PROJECT-PLAN.md for scope and accepted decisions.

- React Native, Expo, TypeScript, MapLibre Native on phones; MapLibre GL JS for browser preview.
- One light appearance with a blue identity. Use src/theme.ts for colors. Keep raspberry for the trail overlay.
- Norwegian Bokmål product copy. Support accessibility and larger text; never communicate trail condition through color alone.
- The public app is curated for Lier through Preppa channel `lier-ski`. Do not hard-code the production site list.
- Navigation is channel-based. Keep direct area and trail links scoped to visible channel areas.
- Read the installed Expo SDK version and matching documentation before using Expo APIs. Install dependencies with `npx expo install` and retain package-lock.json. MapLibre GL JS 6 caused a browser import.meta failure with this toolchain; keep the verified 5.x version until a tested upgrade.
- Add Expo Router when implementing multi-screen navigation. Keep API and GPX logic outside route files.
- Native directories are generated and ignored. Configure native changes through app.json/config plugins rather than hand-editing generated files. Preserve signing configuration.
- Development identifiers are separate from the published apps. Production identifiers must preserve existing store identities; do not publish or change signing accounts without task authorization.
- Use the API's authored distance. GPX supplies geometry and may contain extra sections. Do not trim source GPX or invent trail geometry.
- No offline basemap downloads are implemented. Check provider licensing before adding them; always show attribution.
- Run `npm run typecheck`, `npm run lint`, and `npm test` for relevant changes. Report actual device checks separately from bundle compilation.
- Keep this app focused on Lier. Do not build a generalized Preppa product or speculative shared-package framework.
