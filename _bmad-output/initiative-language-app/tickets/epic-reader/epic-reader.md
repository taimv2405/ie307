---
type: epic
title: Reader
parent: initiative-language-app
covers: [R2]
sources:
  - _bmad-output/initiative-language-app/initiative-language-app.md
  - _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md
companions: []
after: []
refined: false
risk: medium
---

# Reader

## Description

The learner reads a lesson, taps a word to mark it unknown, and sees its Vietnamese meaning and pronunciation without leaving the page (parent R2). Its kickoff, with epic-account-sync and epic-word-lookup, settles the marked word and occurrence shapes and the lookup contract that four epics share.

## Outcome

A learner keeps reading while collecting the words they don't know, each with what it means and how it sounds.

## Done when

- Tapping an unmarked word in a lesson marks it unknown with its lesson and sentence, shows its Vietnamese meaning and pronunciation, and the reader keeps its place.
- "ran", "running" and "Run" mark one word; the reader shows the base form it used and offers the other candidates in one tap (AD-14, AD-15), and the base-form table tests pass in CI.
- Reading and marking work in airplane mode (OKR-5 Passable).
- Tap-to-meaning p95 is ≤ 1.5 s on a mid-range Android phone, read from `lib/logger` timings (OKR-2 Passable).
- The epic's tests ship with it (C6).

## Boundaries

- Needs: the Lesson shape and lessons from epic-import; the lookup contract from epic-word-lookup; the local database and outbox and `packages/contracts` from epic-account-sync; the root layout and word-status colors from epic-vocabulary's shell story (4.1).
- Hands over: `baseForm(token)` and its table, the marked word and occurrence shapes (`packages/contracts/src/marked-word.ts`), and marked words with their saved meaning (AD-9) to epic-word-lookup, epic-review, epic-vocabulary and epic-account-sync; the marking flow to epic-vocabulary's journey tests.
- Out: browsing, editing and deleting marked words (epic-vocabulary); scheduling them (epic-review).

## References

- parent — _bmad-output/initiative-language-app/initiative-language-app.md, sections Requirements (R2)
- prd — _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md, sections Epic map (E02, First epic), Shared nouns and seams, Journeys (UJ-1), OKRs (OKR-2, OKR-5)
- architecture — _bmad-output/initiative-language-app/arch-spine-language-app/arch-spine-language-app.md, sections Invariants and decisions (AD-1, AD-2, AD-9, AD-10, AD-14, AD-15), Contract index, Explicitly deferred decisions
