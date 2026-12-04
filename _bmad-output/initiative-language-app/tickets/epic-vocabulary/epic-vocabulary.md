---
type: epic
title: Vocabulary
parent: initiative-language-app
covers: [R4]
sources:
  - _bmad-output/initiative-language-app/initiative-language-app.md
  - _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md
companions: []
after: []
refined: false
risk: medium
---

# Vocabulary

## Description

All of the learner's marked words are in one place to browse, search, edit and change status, each with every lesson and sentence it was marked in (parent R4). By the 2026-12-04 decision in the parent's Notes, this epic also owns the Maestro harness and the cross-epic journey tests for UJ-1–UJ-3 (OKR-7), and by the UX system it owns the navigation shell, built as its first story.

## Outcome

A learner sees and manages every word they have collected, and the team can show every journey step working on a release build.

## Done when

- The app opens on Lessons with the four tabs from `EXPERIENCE.md`, in English and Vietnamese, light and dark, with the existing settings screen working as before.
- A word marked in the reader appears here with every lesson and sentence it was marked in, and a status changed here shows in the reader and in review.
- Maestro flows cover every UJ-1–UJ-3 step on a signed Android release build and pass without retries (OKR-7; UJ-1 alone is Passable).
- An explicit delete tombstones the marked word, which then leaves the reader and review (AD-15).
- Every vocabulary screen handles loading, error and offline states (C5), and the epic's tests ship with it (C6).

## Boundaries

- Needs: the import flow from epic-import; marked words, their saved meanings and occurrences, and the marking flow from epic-reader; pronunciation and lookup refresh from epic-word-lookup; the review screen and the reminder and review flow from epic-review; the local database and outbox, `packages/contracts`, the signed release build and the sync flows from epic-account-sync.
- Hands over: the navigation shell (root and tab layouts, placeholder tab screens, token fixes and word-status colors) every epic adds its routes to; the Maestro harness every epic's journey steps are tested on.
- Owns after the shell lands: the root and tab layouts; a change to them needs `EXPERIENCE.md` updated first, then this epic's review.
- Out: each epic's own unit and integration tests (each epic, C6); creating marked words (epic-reader); scheduling reviews (epic-review).

## References

- parent — _bmad-output/initiative-language-app/initiative-language-app.md, sections Requirements (R4), Notes
- prd — _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md, sections Epic map (E04), Shared nouns and seams, Journeys (UJ-1–UJ-3), OKRs (OKR-1, OKR-7)
- architecture — _bmad-output/initiative-language-app/arch-spine-language-app/arch-spine-language-app.md, sections Invariants and decisions (AD-3, AD-9, AD-15), Consistency conventions (Tests), Structural seed and operations (Verification gates)
- ux — _bmad-output/initiative-language-app/ux-system-language-app/EXPERIENCE.md, sections Information Architecture, Navigation Shell; DESIGN.md, sections Colors, Components
