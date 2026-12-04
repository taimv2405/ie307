<!-- bmad:context -->
<!-- Verified 2026-12-03 against 5984e30. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## mobile

Expo/React Native app for Android and iOS (SDK 58, Expo Router, NativeWind, React Native Reusables). Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Policy

- Never create or edit `ios/` or `android/` by hand. They are Continuous Native Generation output and gitignored, even when present locally. Configure native behavior in `app.json` and config plugins.

## Where things are

- Routes live in `src/app/`: every file there is a screen, and `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.

## Running and verifying

- Add dependencies with `pnpm expo install <pkg>` (`--dev` for devDependencies, not `-- --dev`) so versions match the Expo SDK. CI fails on mismatches.
- Run EAS CLI as `pnpm dlx eas-cli@latest <command>`; use that wherever docs show bare `eas`. EAS builds, signs, and submits in the cloud (`build`, `submit`) and ships OTA updates (`update`), so no local Xcode or Android Studio is needed. Docs: https://docs.expo.dev/eas/index.md
- Expo Go only includes its bundled native modules. After adding a library with native code, make a development build: `pnpm expo run:ios|android` locally, or `pnpm dlx eas-cli@latest build --profile development` (define that profile in `eas.json` first).

## Conventions that differ from defaults

- Expo ships breaking changes every SDK release, so APIs you remember are likely renamed, moved, or removed. Before writing code that touches an Expo, EAS, or React Native API:
  1. Read the major version of the `expo` package in `package.json`.
  2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
  3. For anything else, fetch https://docs.expo.dev/llms.txt, an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the page you need; never answer from memory.
- Use Expo Router for all navigation; import `Link`, `router`, and `useLocalSearchParams` from `expo-router`. Docs: https://docs.expo.dev/router/introduction.md
- Check your available skills before adding dependencies.
- For UI, check React Native Reusables first. If it has the component you need, add it with `pnpm dlx @react-native-reusables/cli@latest add <name>`.
- All user-facing text goes through `t()` from `react-i18next`. Add every key to both `src/lib/i18n/locales/en/` and `vi/`; typecheck fails if `vi` lacks a key that `en` has.

## Known pitfalls

- Components added by the React Native Reusables CLI come with web-sized heights. Resize interactive ones to at least 48dp on native (`h-12`), as `components/ui/button.tsx` and `select.tsx` do; this has needed fixing twice.

<!-- /bmad:context -->
