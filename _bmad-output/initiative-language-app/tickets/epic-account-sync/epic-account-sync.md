---
type: epic
title: Account & sync
parent: initiative-language-app
covers: [R6]
sources:
  - _bmad-output/initiative-language-app/initiative-language-app.md
  - _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md
companions: []
after: []
refined: false
risk: high
---

# Account & sync

## Description

The learner signs in with Google, the work they did as a guest moves into the account, and lessons, marked words, reviews and settings stay in sync across their devices in real time and through offline periods (parent R6). This epic also lands the shared base the other epics write through, and it owns release signing, the per-build API URL and CI deploys.

## Outcome

A learner picks up on a second device where they left off, with nothing lost or duplicated, and needs an account only to sync.

## Done when

- UJ-2 passes on two Android devices: a word marked on one shows on the other with p95 ≤ 10 s in timed two-device runs, read from `lib/logger` push-to-pull timings (OKR-4 Passable).
- Edits made offline on both devices arrive after reconnecting with nothing lost or duplicated, and the INV-7 convergence test passes in CI (C7).
- Guest work done before sign-in shows in the account after sign-in, and a sign-out whose push fails wipes nothing (C3, AD-5).
- API e2e tests against a real Postgres show another learner's token gets nothing (C1, C2).
- A signed Android release build, pointed at the hosted API by its build profile, signs in and syncs (OKR-6 Passable).

## Boundaries

- Hands over: the local database and outbox (AD-1, AD-4) and `packages/contracts` with the ID helpers and clock (AD-2, AD-3, AD-8) to epic-import, epic-word-lookup, epic-reader, epic-review and epic-vocabulary; the signed release build to epic-vocabulary's journey tests.
- Needs: the Lesson shape from epic-import; the marked word and occurrence shapes, agreed sync-ready at Reader's kickoff, and the marking flow from epic-reader; the Review shape, the reminder reschedule to call after each pull (AD-11), and the review flow from epic-review; the Settings tab from epic-vocabulary's shell story (4.1).
- Owns: Play internal testing and store listing too (OKR-6 Good, Excellent), by the assumption in the parent's Notes.
- Out: the noun shapes themselves (their epics own them); the Maestro harness and journey tests (epic-vocabulary); per-noun API routes (AD-4).
- Must not change: the existing settings screen; settings sync as one document.

## References

- parent — _bmad-output/initiative-language-app/initiative-language-app.md, sections Requirements (R6), Notes
- prd — _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md, sections Epic map (E06), Journeys (UJ-2), OKRs (OKR-4, OKR-5, OKR-6)
- architecture — _bmad-output/initiative-language-app/arch-spine-language-app/arch-spine-language-app.md, sections Invariants and decisions (AD-1–AD-8, AD-11–AD-13), Structural seed and operations, Contract index, Explicitly deferred decisions, Open questions
