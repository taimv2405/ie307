---
type: epic
title: Review
parent: initiative-language-app
covers: [R5]
sources:
  - _bmad-output/initiative-language-app/initiative-language-app.md
  - _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md
companions: []
after: []
refined: false
risk: medium
---

# Review

## Description

Marked words are scheduled for review and shown with their meaning, pronunciation and sentence, and local reminders tell the learner when reviews are due (parent R5). This epic chooses the review scheduling algorithm.

## Outcome

A learner is reminded when words are due and goes straight into reviewing them, online or offline.

## Done when

- A word marked today comes due, its reminder arrives, tapping it opens the review, and reviewing it moves its schedule (UJ-3).
- 8 of 10 test reminders on an Android phone arrive within 5 minutes of their scheduled time and open the due review (OKR-8 Passable).
- Reviewing works in airplane mode from the meaning saved on the marked word (OKR-5 Good, AD-9).
- Reviews are insert-only (AD-3), and the epic's tests ship with it (C6).

## Boundaries

- Needs: marked words, their saved meanings and occurrences from epic-reader; pronunciation and lookup refresh from epic-word-lookup; the local database and outbox and `packages/contracts` from epic-account-sync; the Review tab and its due badge from epic-vocabulary's shell story (4.1).
- Hands over: the Review shape (`packages/contracts/src/review.ts`), the reminder reschedule called after each pull (AD-11), and the review flow to epic-account-sync; the review screen and the reminder and review flow to epic-vocabulary.
- Out: server push notifications (AD-11); changing a word's status by hand (epic-vocabulary).

## References

- parent — _bmad-output/initiative-language-app/initiative-language-app.md, sections Requirements (R5)
- prd — _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md, sections Epic map (E05), Shared nouns and seams, Journeys (UJ-3), OKRs (OKR-5, OKR-8)
- architecture — _bmad-output/initiative-language-app/arch-spine-language-app/arch-spine-language-app.md, sections Invariants and decisions (AD-3, AD-9, AD-11, AD-15), Contract index, Explicitly deferred decisions
