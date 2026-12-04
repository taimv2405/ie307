---
title: "Language App — UX System"
template: ux-system
label: "System UX Design"
version: 1.0.0
status: final
created: "2026-12-04"
updated: "2026-12-04"
sources:
  - _bmad-output/initiative-language-app/initiative-language-app.md
  - _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md
  - _bmad-output/initiative-language-app/arch-spine-language-app/arch-spine-language-app.md
  - _bmad-output/initiative-language-app/tickets/tickets.toml
  - docs/course/huongdan2.md
  - apps/mobile/AGENTS.md
  - apps/mobile/src/global.css
  - apps/mobile/tailwind.config.js
  - apps/mobile/src/lib/theme/index.ts
  - apps/mobile/src/app/_layout.tsx
---

# Language App — UX System

## Table of Contents

- [Design brief and foundation](#design-brief-and-foundation): form factor, inherited system, what stays unchanged
- [Visual identity and tokens](#visual-identity-and-tokens): direction A Teal refined, token fixes, word-status colors
- [Information architecture](#information-architecture): four tabs, full-screen tasks, who owns the navigation shell and the Lessons tab
- [Component and state patterns](#component-and-state-patterns): meaning sheet, status line, loading, offline, permission states
- [Interaction and accessibility](#interaction-and-accessibility): back behavior, banned patterns, bilingual voice, accessibility floor
- [Key system flows](#key-system-flows): KF-1 to KF-3, one per PRD journey
- [Artifacts and handoffs](#artifacts-and-handoffs): mockups, sketches, follow-ups for other agents
- [Open questions](#open-questions)

## Design brief and foundation

- Builds under the [Language App initiative](../initiative-language-app.md), its [PRD](../prd-language-app/prd-language-app.md) and [architecture spine](../arch-spine-language-app/arch-spine-language-app.md). The two contracts are [DESIGN.md](DESIGN.md) (visual tokens) and [EXPERIENCE.md](EXPERIENCE.md) (navigation, states, flows); this file indexes them and records the decisions.
- Form factor: Android phone first, portrait and landscape; a tablet appears in UJ-2. iOS is a stretch with the same structure (INV-4).
- Extends an existing system rather than founding a brand: React Native Reusables (shadcn "new-york") on NativeWind, tokens in [`global.css`](../../../apps/mobile/src/global.css), mirrored for navigation in [`lib/theme`](../../../apps/mobile/src/lib/theme/index.ts). The theme picker offers System, Light and Dark.
- Kept unchanged (initiative Boundaries): theme picker, saved settings, English and Vietnamese interface, landscape and safe-area layouts, 48dp touch targets.
- Each epic's `ux-epic` inherits both contracts and adds its own screens, fields and microcopy.

## Visual identity and tokens

- **Direction A, Teal refined** (decided 2026-12-04), picked over B Paper & ink and C Highlighter ([sketch of all three](.working/directions.html)). The current teal stays the one brand color; system sans everywhere, no bundled font. Details in [DESIGN.md](DESIGN.md).
- **Fixes to existing tokens:** light `muted-foreground` to `#5B6B6F` (4.14 → 4.99:1 on `muted`); dark `primary` to `#2DD4BF` with dark text `#042F2E` on it (2.62 → 10.59:1 on the background, which the active tab and links use); splash background from Expo's blue to the app's own background. See [DESIGN.md#colors](DESIGN.md#colors).
- **New tokens:** `primary-container` (active tab pill, speak button), `word-unknown` (amber wash), `word-learning` (teal wash plus an underline, so status never relies on color), and reading, headword and meaning type roles.
- Every text pair is ≥ 4.5:1 in both modes, measured, not estimated.

## Information architecture

Full contract: [EXPERIENCE.md#information-architecture](EXPERIENCE.md#information-architecture).

- **Four bottom tabs**, Lessons · Words · Review · Settings (decided 2026-12-04). Lessons is where the app opens. Import, Reader, Word detail and a review session open full screen above the tabs; a reminder deep-links to the review session. Account and sign-in live at the top of the Settings tab. A differentiator tab would be the fifth, the most Android's bottom bar holds.
- **Navigation shell: epic-vocabulary** (decided 2026-12-04), settling the open question in the [initiative's Notes](../initiative-language-app.md#notes). It lands as Vocabulary's first story with no `after`: the tab layout, placeholder tab screens, the moved settings route, the token fixes (decided 2026-12-04, so the word colors exist before Reader needs them), `nav.*` and `common.*` keys, and test IDs for the journeys. After that, each epic owns only its own routes; changing the root or tab layout needs an update to `EXPERIENCE.md` first. Chosen because Vocabulary is the lightest epic and already owns the cross-epic journey tests that walk the shell. See [EXPERIENCE.md#navigation-shell](EXPERIENCE.md#navigation-shell).
- **Lessons tab: epic-import** (decided 2026-12-04), since Import creates lessons and owns the importing and import-failed states shown there.

## Component and state patterns

- Visual specs in [DESIGN.md#components](DESIGN.md#components); behavior in [EXPERIENCE.md#component-patterns](EXPERIENCE.md#component-patterns) and [EXPERIENCE.md#state-patterns](EXPERIENCE.md#state-patterns).
- **Meaning sheet:** opens at once, fills in the meaning when lookup answers, never covers the tapped word, and keeps the page scrollable.
- **Offline is not an error** (spine): local data shows normally; only network-only actions say so, at the point of need. No global offline banner.
- **Loading:** nothing for 300 ms, then skeletons; never a full-screen spinner over local data. A new device's first pull shows "Syncing your lessons…" instead of empty states.
- **Permissions** (camera, notifications) are asked in context with a one-line reason, never at launch; denial never blocks the rest of the app.

## Interaction and accessibility

- **Accessibility:** practical floor, no formal WCAG commitment (decided 2026-12-04): 48dp targets, TalkBack labels, roles and states, system font scaling without clipping, reduce motion, text ≥ 4.5:1. See [EXPERIENCE.md#accessibility-floor](EXPERIENCE.md#accessibility-floor).
- **Back** closes the overlay, then the task, then returns to Lessons, then leaves; a cold start from a reminder backs out to the Review tab.
- **Banned:** sign-in walls, full-screen spinners over local data, raw error text, English-only strings, stacked overlays, swipe-only or long-press-only actions, pull-to-refresh.
- **Voice:** calm, short, bilingual, with a shared English–Vietnamese term list and microcopy patterns in [EXPERIENCE.md#voice-and-tone](EXPERIENCE.md#voice-and-tone).

## Key system flows

Full steps and failure paths in [EXPERIENCE.md#key-flows](EXPERIENCE.md#key-flows), with Tai, the PRD's protagonist.

| Flow                                          | PRD journey | Climax                                                                      |
| --------------------------------------------- | ----------- | --------------------------------------------------------------------------- |
| **KF-1 — Learn the words in content I chose** | UJ-1        | "reluctant" comes back in review inside the sentence from Tai's own book    |
| **KF-2 — Pick up on another device**          | UJ-2        | The tablet opens the same lesson with the phone's words already highlighted |
| **KF-3 — Come back from a review reminder**   | UJ-3        | "All caught up", and the Review badge clears                                |

## Artifacts and handoffs

- [mockups/shell.html](mockups/shell.html): the four tabs, the reader with its meaning sheet, and a state switcher (populated, empty, loading, offline), in light and dark and with Vietnamese tab labels. Checked: no overflow, all controls ≥ 48 px.
- [.working/directions.html](.working/directions.html): the three directions compared; A was chosen.
- `DESIGN.md` and `EXPERIENCE.md` win over any mockup.
- **For Sofia (PO):** add the shell story to epic-vocabulary and Lessons tab ownership to epic-import's boundaries, and record the shell decision in the initiative's Notes.

## Open questions

| Question                                                                                                                                    | Owner                                                                                | Revisit when                              |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------- |
| **App name and icon:** still "ie307" and Expo's template icon                                                                               | epic-account-sync, which owns the store listing; Sally can run a brand identity pass | Before Play internal testing (OKR-6 Good) |
| **A meaning missing after an offline mark:** who fills it in later, Reader on the next open, or Vocabulary and Review refreshing it (AD-9)? | epic-reader with epic-word-lookup                                                    | Reader's kickoff                          |
| **Undoing a mark** tombstones its occurrence (AD-15); confirm that is the intended mapping                                                  | epic-reader with epic-account-sync                                                   | Reader's kickoff                          |
| **Vietnamese microcopy** in `EXPERIENCE.md`: "Thêm bài" is confirmed; the rest needs a read by a native speaker on the team                 | The team                                                                             | Before the shell story merges             |
| **Reminder text language** when the learner changes the app language after reminders are scheduled                                          | epic-review                                                                          | Review's inception                        |
