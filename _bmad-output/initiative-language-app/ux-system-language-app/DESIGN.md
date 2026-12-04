---
name: Language App
description: IE307 language-learning app. React Native Reusables (shadcn new-york) on NativeWind; tokens live in apps/mobile/src/global.css and lib/theme. Direction A, Teal refined.
status: final
updated: "2026-12-04"
colors:
  background: "#FFFFFF"
  foreground: "#090B0C"
  card: "#FFFFFF"
  card-foreground: "#090B0C"
  popover: "#FFFFFF"
  popover-foreground: "#090B0C"
  primary: "#00786F"
  primary-foreground: "#F0FDFA"
  primary-container: "#CCFBF1"
  primary-container-foreground: "#090B0C"
  secondary: "#F4F4F5"
  secondary-foreground: "#18181B"
  muted: "#F1F3F3"
  muted-foreground: "#5B6B6F"
  accent: "#F1F3F3"
  accent-foreground: "#161B1D"
  destructive: "#E7000B"
  border: "#E3E7E8"
  input: "#E3E7E8"
  ring: "#9CA8AB"
  word-unknown: "#FDE68A"
  word-learning: "#CCFBF1"
  word-learning-mark: "#00786F"
  splash-background: "#FFFFFF"
  background-dark: "#090B0C"
  foreground-dark: "#F9FBFB"
  card-dark: "#161B1D"
  card-foreground-dark: "#F9FBFB"
  popover-dark: "#161B1D"
  popover-foreground-dark: "#F9FBFB"
  primary-dark: "#2DD4BF"
  primary-foreground-dark: "#042F2E"
  primary-container-dark: "#134E4A"
  primary-container-foreground-dark: "#F9FBFB"
  secondary-dark: "#27272A"
  secondary-foreground-dark: "#FAFAFA"
  muted-dark: "#22292B"
  muted-foreground-dark: "#9CA8AB"
  accent-dark: "#22292B"
  accent-foreground-dark: "#F9FBFB"
  destructive-dark: "#FF6467"
  border-dark: "#222324"
  input-dark: "#2E3030"
  ring-dark: "#67787C"
  word-unknown-dark: "#5C4813"
  word-learning-dark: "#134E4A"
  word-learning-mark-dark: "#2DD4BF"
  splash-background-dark: "#090B0C"
typography:
  screen-title:
    note: "Platform header — Android top app bar title, 20sp (set in _layout.tsx) · iOS large/inline title"
    fontSize: 20px
    fontWeight: "500"
  h3:
    fontSize: 24px
    fontWeight: "600"
    lineHeight: "32px"
  body:
    note: "System sans — Roboto on Android, SF Pro on iOS"
    fontSize: 16px
    fontWeight: "400"
    lineHeight: "24px"
  label:
    fontSize: 14px
    fontWeight: "500"
    lineHeight: "20px"
  caption:
    fontSize: 13px
    fontWeight: "400"
    lineHeight: "18px"
  tab-label:
    fontSize: 12px
    fontWeight: "500"
    lineHeight: "16px"
  reading:
    fontSize: 18px
    fontWeight: "400"
    lineHeight: "30px"
  headword:
    fontSize: 26px
    fontWeight: "600"
    lineHeight: "32px"
  meaning:
    fontSize: 18px
    fontWeight: "400"
    lineHeight: "26px"
rounded:
  sm: 6px
  md: 8px
  lg: 10px
  xl: 16px
  full: 9999px
spacing:
  "1": 4px
  "2": 8px
  "3": 12px
  "4": 16px
  "5": 20px
  "6": 24px
  "8": 32px
  screen-margin: 16px
  touch-min: 48px
  reading-max-width: 640px
  list-max-width: 720px
components:
  button-primary:
    background: "{colors.primary}"
    foreground: "{colors.primary-foreground}"
    radius: "{rounded.md}"
    height: 52px
  button-small:
    height: "{spacing.touch-min}"
  tab-bar:
    background: "{colors.card}"
    border-top: "{colors.border}"
    height: 80px
  tab-active-indicator:
    background: "{colors.primary-container}"
    foreground: "{colors.primary-container-foreground}"
    radius: "{rounded.full}"
  tab-inactive:
    foreground: "{colors.muted-foreground}"
    typography: "{typography.tab-label}"
  badge-due:
    background: "{colors.primary}"
    foreground: "{colors.primary-foreground}"
    radius: "{rounded.full}"
  fab-import:
    background: "{colors.primary}"
    foreground: "{colors.primary-foreground}"
    radius: "{rounded.xl}"
    height: 56px
  list-card:
    background: "{colors.card}"
    border: "{colors.border}"
    radius: "{rounded.lg}"
    padding: "{spacing.4}"
    min-height: "{spacing.touch-min}"
  word-unknown:
    background: "{colors.word-unknown}"
    foreground: "{colors.foreground}"
    radius: "{rounded.sm}"
  word-learning:
    background: "{colors.word-learning}"
    foreground: "{colors.foreground}"
    underline: "{colors.word-learning-mark}"
    radius: "{rounded.sm}"
  word-selected:
    outline: "{colors.primary}"
    outline-width: 2px
  meaning-sheet:
    background: "{colors.card}"
    radius-top: "{rounded.xl}"
    headword: "{typography.headword}"
    meaning: "{typography.meaning}"
    padding: "{spacing.5}"
  speak-button:
    background: "{colors.primary-container}"
    foreground: "{colors.primary-container-foreground}"
    size: "{spacing.touch-min}"
    radius: "{rounded.full}"
  status-line:
    foreground: "{colors.muted-foreground}"
    typography: "{typography.caption}"
  skeleton:
    background: "{colors.muted}"
    radius: "{rounded.md}"
  inline-error:
    foreground: "{colors.destructive}"
    action: "{colors.primary}"
---

## Brand & Style

A clean study tool built on what the app already has. Teal is the one brand color, carried over from the React Native Reusables theme in [`global.css`](../../../apps/mobile/src/global.css). Everything else stays neutral, so the lesson text and the learner's marked words are the most colorful things on screen. No new font: the system sans (Roboto on Android) is used everywhere, including the reader.

This file is the token contract. `global.css` (HSL CSS variables) and [`lib/theme/index.ts`](../../../apps/mobile/src/lib/theme/index.ts) (navigation theme) implement it and change together; a new color token also needs its entry in [`tailwind.config.js`](../../../apps/mobile/tailwind.config.js). Chart tokens (`--chart-1` to `--chart-5`) stay in `global.css` unchanged and unused until a screen needs a chart.

## Colors

Light and dark are both first-class; the existing theme picker (System, Light, Dark) chooses between them. Dark-mode tokens carry a `-dark` suffix here and live under `.dark:root` in `global.css`.

**Changed from the current `global.css`** (the "fix the gaps" part of direction A):

| Token                      | Was                      | Now                                    | Why                                                                                                   |
| -------------------------- | ------------------------ | -------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `muted-foreground` (light) | `#67787C`                | `#5B6B6F` (`192 9.9% 39.6%`)           | Was 4.14:1 on `muted`; now 4.99:1                                                                     |
| `primary-dark`             | `#005F5A`                | `#2DD4BF` (`172.5 66% 50.4%`)          | Was 2.62:1 on the dark background, where navigation uses it for the active tab and links; now 10.59:1 |
| `primary-foreground-dark`  | `#F0FDFA`                | `#042F2E` (`178.6 84.3% 10%`)          | Dark text on the lighter teal, 7.77:1                                                                 |
| Splash background          | `#208AEF` (Expo default) | `{colors.splash-background}` / `-dark` | Matches the app's own background instead of Expo's blue                                               |

**Added:**

- **Primary container (`#CCFBF1` `167.2 85.5% 89.2%` / `#134E4A` `175.9 60.8% 19%`)**: the active tab's pill and the speak button. Quiet teal, with `foreground` text on it (17.5:1 light, 9.12:1 dark).
- **Word unknown (`#FDE68A` `48 96.6% 76.7%` / `#5C4813` `43.6 65.8% 21.8%`)**: amber wash behind an unknown word in the reader. Text on it is `foreground` (15.84:1 light, 8.46:1 dark).
- **Word learning (`#CCFBF1` / `#134E4A`, the same HSL as primary container)** plus **learning mark (`#00786F` / `#2DD4BF`, the primary values)**: teal wash with an underline in the mark color. The underline matters because the light wash is faint (1.13:1 against white), so status never relies on color alone.
- **Known words have no token**: they render as plain text. Known means done; the page stays clean.

Same raw teal-100 serves `primary-container` and `word-learning`; they are separate semantic tokens so either can move without dragging the other.

**Verified contrast** (text pairs, WCAG formula, all ≥ 4.5:1): foreground on background 19.72 / 18.99; primary on background 5.36 / 10.59; primary-foreground on primary 5.14 / 7.77; muted-foreground on background 5.56 / 8.08 and on card 5.56 / 7.12; destructive on card 4.77 / 6.02; white on the dark destructive button (`destructive/60`) 6.47.

Avoid: a second brand color, gradients, status colors outside the word tokens, red for anything that is not an error or a destructive action. A due count is not an error, so its badge is teal.

## Typography

System sans at every level, so Vietnamese diacritics render with the platform's own font and nothing is bundled. Every size is in sp and scales with the system font setting.

| Role           | Size / line height | Used for                                                        |
| -------------- | ------------------ | --------------------------------------------------------------- |
| `screen-title` | 20                 | Native header titles (already set in `_layout.tsx` for Android) |
| `h3`           | 24 / 32, semibold  | Empty-state headings, review card word                          |
| `body`         | 16 / 24            | Default text (`Text` component)                                 |
| `label`        | 14 / 20, medium    | Buttons, chips, section labels                                  |
| `caption`      | 13 / 18            | Metadata, sync status line                                      |
| `tab-label`    | 12 / 16, medium    | Bottom tab labels                                               |
| `reading`      | 18 / 30            | Lesson text in the reader                                       |
| `headword`     | 26 / 32, semibold  | The word at the top of the meaning sheet                        |
| `meaning`      | 18 / 26            | The Vietnamese meaning in the sheet and review                  |

The existing `Text` variants (`h1`–`h4`, `lead`, `muted`, `small`) stay; the roles above are what new screens use.

## Layout & Spacing

Tailwind's 4-based scale, as NativeWind ships it, plus the existing `13` (52px) for default button height. Screen margin is 16 (`p-4`); vertical gap between list cards 8–12; between sections 16 (`gap-4`, as the settings screen does).

- **Touch targets** are at least 48 (`{spacing.touch-min}`, `h-12`); default buttons are 52 (`h-13`). The known pitfall stands: resize React Native Reusables components on native.
- **Width**: in landscape and on tablets, reading text caps at `{spacing.reading-max-width}` (about 70 characters per line) and lists at `{spacing.list-max-width}`, centered. Bottom tabs stay at the bottom at every width.
- **Safe areas**: screens use `ScreenContainer` (left, right, bottom edges); the native header owns the top edge, and on tab screens the tab bar owns the bottom.

## Elevation & Depth

Flat. Cards separate from the background by a hairline `border` in light mode and by the `card` tone in dark mode. Shadows only where something floats over content: the import button and the meaning sheet (`shadow-md`), and buttons' existing `shadow-sm shadow-black/5`.

## Shapes

`lg` (10, the existing `--radius`) for cards and inputs; `md` (8) for buttons; `sm` (6) for word highlights; `xl` (16) for the meaning sheet's top corners and the import button; `full` for the tab pill, badges and the speak button.

## Components

React Native Reusables components keep their visual specs (button, select, text, and any added later, such as dialog or skeleton), resized to 48dp on native. Components specific to this app:

- **Tab bar**: four tabs on `card`, hairline top border. The active tab shows a `primary-container` pill behind its icon and a medium-weight label; inactive tabs use `muted-foreground`. Icons from `lucide-react-native`: `BookOpen` (Lessons), `Languages` (Words), `RefreshCcw` (Review), `Settings`.
- **Due badge**: teal pill on the Review tab icon with the due count, `99+` above 99; hidden at zero.
- **Import button**: extended floating button, camera icon plus label, bottom-right of the Lessons tab, 16 from the edges.
- **List card**: lessons and words. Title in `body` medium, one metadata line in `caption` `muted-foreground`. A card in progress shows a thin `primary` progress bar on `muted`; a failed one shows an inline error with a text action.
- **Word highlight**: unknown is a `word-unknown` wash; learning is a `word-learning` wash plus a 2px underline in `word-learning-mark`; known is plain. The tapped word gets a 2px `primary` outline while its sheet is open.
- **Meaning sheet**: bottom sheet on `card`, top corners `xl`, a grab handle, the headword with a speak button on the right, the meaning below, then a hairline and one line of `caption` with the mark result and its actions.
- **Speak button**: 48 circle, `primary-container`, speaker icon; it shows a stop icon while speaking.
- **Status line**: one `caption` line in `muted-foreground` with a small dot, for sync status.
- **Skeleton**: `muted` blocks shaped like the rows they replace.
- **Account section**: top of the Settings tab, under a `caption` section label; settings-style rows like the existing theme and language rows, and a full-width outline "Sign in with Google" button when signed out.
- **Toast**: the existing `sonner-native` outlet, bottom-center, following the color scheme; unchanged.

## Do's and Don'ts

| Do                                                                        | Don't                                                         |
| ------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Change `global.css` and `lib/theme/index.ts` in the same commit           | Hardcode a hex in a component; use the Tailwind token classes |
| Use the word tokens only for word status                                  | Reuse amber or the learning teal for anything else            |
| Keep teal for the one primary action per screen, the active tab and links | Put two filled primary buttons on one screen                  |
| Give learning words the underline as well as the wash                     | Show word status by color alone                               |
| Check new token pairs at ≥ 4.5:1 in both modes                            | Add a color that only works in light mode                     |
