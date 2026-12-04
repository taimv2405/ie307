---
type: epic
title: Import
parent: initiative-language-app
covers: [R1]
sources:
  - _bmad-output/initiative-language-app/initiative-language-app.md
  - _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md
companions: []
after: []
refined: false
risk: medium
---

# Import

## Description

A phone photo of a real English book page becomes a lesson the learner can read (parent R1). This epic chooses the text recognition engine and settles which other import sources come in (OQ-5) and the photo accuracy bands (OQ-3).

## Outcome

A learner turns a page of a book they are reading into a lesson without typing it.

## Done when

- A phone photo of a real English book page becomes a readable lesson on an Android phone.
- At least 90% of words on about 20 real phone photos of book pages read correctly against typed transcripts (OKR-3 Passable, bands set by OQ-3).
- A failed recognition leaves the lesson in "import failed", and every import screen handles loading, error and offline states (C5).
- Lessons are written only through the local database and its outbox (AD-1, AD-4), and the epic's tests ship with it (C6).

## Boundaries

- Owns: the Lessons tab (`/`), where the app opens, with its importing and import-failed states (UX system, 2026-12-04).
- Needs: the local database and outbox and `packages/contracts` from epic-account-sync; the tab layout and placeholder Lessons screen from epic-vocabulary's shell story (4.1).
- Hands over: the Lesson shape (`packages/contracts/src/lesson.ts`) and lessons to epic-reader; the shape, sync-ready, to epic-account-sync; the import flow to epic-vocabulary's UJ-1 journey test.
- If cloud recognition is picked: the service's free quota and a hard spend cap are recorded before use, and the guest API route question in the parent's Notes goes to Winston.
- Out: reading and marking (epic-reader); syncing the source photo, which stays on the device that took it.

## References

- parent — _bmad-output/initiative-language-app/initiative-language-app.md, sections Requirements (R1), Notes
- prd — _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md, sections Epic map (E01), OKRs (OKR-3), Deferred decisions and risks (OQ-3, OQ-5)
- architecture — _bmad-output/initiative-language-app/arch-spine-language-app/arch-spine-language-app.md, sections AI and probabilistic boundaries, Invariants and decisions (AD-1, AD-2, AD-4), Contract index, Explicitly deferred decisions
- ux — _bmad-output/initiative-language-app/ux-system-language-app/EXPERIENCE.md, sections Information Architecture, State Patterns
