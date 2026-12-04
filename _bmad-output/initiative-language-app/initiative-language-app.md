---
type: initiative
title: Language App
parent: none
sources:
  - _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md
companions:
  - _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md
  - _bmad-output/initiative-language-app/arch-spine-language-app/arch-spine-language-app.md
  - _bmad-output/initiative-language-app/ux-system-language-app/ux-system-language-app.md
  - _bmad-output/initiative-language-app/ux-system-language-app/DESIGN.md
  - _bmad-output/initiative-language-app/ux-system-language-app/EXPERIENCE.md
after: []
risk: high
---

# Language App

## Description

The IE307 language-learning app, built around one loop: import English content, read it, mark unknown words with their Vietnamese meaning and pronunciation, and review them later, on Android first, online or offline, across a learner's devices. Derived from the [PRD](prd-language-app/prd-language-app.md); the [architecture spine](arch-spine-language-app/arch-spine-language-app.md) is the technical contract every epic builds against.

## Outcome

A learner turns English content they chose into words they have reviewed, without help, on a real phone online or offline, and the team scores well on the course grading criteria as judged by the instructor.

## Requirements

- R1 (E01): A phone photo of a real English book page becomes a lesson the learner can read.
- R2 (E02): Tapping an unmarked word in a lesson marks it unknown with its lesson and sentence, and shows its Vietnamese meaning and pronunciation while the reader keeps its place.
- R3 (E03): Any English word gets its Vietnamese meaning and English pronunciation, for the reader and for review; shown when a sample of common words each return a correct meaning and play their pronunciation.
- R4 (E04): Every marked word is in one place to browse, search, edit and change status, with every lesson and sentence it was marked in; a status changed there shows in the reader and in review.
- R5 (E05): Marked words are scheduled for review and shown with their meaning, pronunciation and sentence; shown when a word marked today comes due, its reminder arrives, tapping it opens the review, and reviewing it moves its schedule.
- R6 (E06): The learner signs in, guest work moves into the account, and lessons, marked words, reviews and settings stay in sync across devices in real time and through offline periods; shown when UJ-2 passes within the sync latency band with nothing lost or duplicated.
- R7 (E07): A reserved slot for the differentiator; its outcome and measure are set when it is chosen (OQ-1, OQ-2).

## Constraints

- C1 (INV-1): The API reads or changes a learner's synced lessons, marks and review history only for that learner, signed in, and rejects every other request.
- C2 (INV-2): A learner sees and changes only their own lessons, marks and review history.
- C3 (INV-3): Import, read, mark and review work without an account; signing in is needed only to sync, and guest work moves into the account on sign-in.
- C4 (INV-4): Every feature runs on Android; iOS is a stretch, in the Excellent bands of OKR-6, OKR-7 and OKR-8.
- C5 (INV-5): Every screen handles loading, error and offline states.
- C6 (INV-6): Every feature ships with its tests.
- C7 (INV-7): Lessons, marks and review history are never lost or duplicated, changes made offline included.
- C8 (INV-8): All interface text is in English and Vietnamese.

## Done when

- At least 3 of 5 classmate testers finish UJ-1 on their first try without help, in moderated sessions before the demo (OKR-1).
- In-app timing logs from test sessions show lookup p95 ≤ 1.5 s on a mid-range Android phone with every meaning correct (OKR-2), and two-device sync p95 ≤ 10 s with nothing lost or duplicated (OKR-4).
- At least 90% of words on about 20 real phone photos of book pages read correctly against typed transcripts (OKR-3, bands set by OQ-3).
- Maestro flows in airplane mode pass read and mark (OKR-5), and 8 of 10 test reminders on Android arrive within 5 minutes and open the due review (OKR-8).
- A signed Android release build runs UJ-1 (OKR-6), and every UJ-1 step is covered by Maestro flows that pass on it without retries (OKR-7).

## Boundaries

- Out for now: anything beyond E01–E07; it can be added later, especially once the differentiator is picked, and nothing is ruled out for good.
- Out: study languages other than English, and meanings in languages other than Vietnamese.
- Out as a requirement: iOS (a stretch only, C4).
- Must not change: the theme picker, saved settings, English and Vietnamese interface, landscape and safe-area layouts, and 48dp touch targets of the existing app.
- Touch point: navigation shell, the root and tab layouts under `apps/mobile/src/app/` — every epic adds its routes inside it, and a change to it needs `EXPERIENCE.md` updated first; owner: epic-vocabulary.
- Touch point: settings store (MMKV, existing settings screen) — synced as one document; owner: epic-account-sync.
- Touch point: local database and outbox, `apps/mobile/src/lib/db` (AD-1, AD-4) — every writing epic writes through it; owner: epic-account-sync.
- Touch point: `packages/contracts` (AD-8) — each epic adds the shapes the spine's contract index assigns it; package owner: epic-account-sync.
- Touch point: `baseForm(token)` and its table (AD-14) — the key for marked words and lookup; owner: epic-reader.
- Touch point: `lookup(word)`, `apps/mobile/src/lib/lookup` (AD-10) — called by reader, vocabulary and review; owner: epic-word-lookup.
- Touch point: `apps/mobile/src/lib/logger.ts` — timing logs for OKR-2 and OKR-4; existing app.
- Touch point: outside seams — text recognition (epic-import), dictionary source and phone text-to-speech (epic-word-lookup), OS notifications (epic-review), Google sign-in, hosting, EAS build profiles and release signing (epic-account-sync).
- Touch point: `.github/workflows/ci.yml` — every epic's tests run there; CI deploys owned by epic-account-sync, Maestro journey jobs by epic-vocabulary.
- Tracer path: a book-page photo becomes a lesson (E01), the learner taps a word in it (E02) and sees and hears its meaning (E03), the word sits in vocabulary (E04), a reminder opens its review (E05), and the same word shows on a second device (E06).

## References

- prd — _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md, sections OKRs, Invariants, Shared nouns and seams, Journeys, Epic map, Deferred decisions and risks
- architecture — _bmad-output/initiative-language-app/arch-spine-language-app/arch-spine-language-app.md, sections Invariants and decisions (AD-1–AD-15), Contract index, Capability map, Explicitly deferred decisions
- ux — _bmad-output/initiative-language-app/ux-system-language-app/ux-system-language-app.md, with DESIGN.md (tokens, components) and EXPERIENCE.md, sections Information Architecture, Navigation Shell, State Patterns, Key Flows

## Notes

- Assumption: Done when reads each OKR at its Passable band, the floor; the PRD names no target band and revisits bands as epics land.
- Assumption: Play internal testing and store listing (OKR-6 Good, Excellent) go with release signing in epic-account-sync.
- Open question: OQ-1 the unmet need learners who import their own content can't meet today — epic-differentiator, before the report's gap statement is written.
- Open question: OQ-2 how the differentiator is measured (creativity key result) — epic-differentiator, when it is chosen.
- Open question: OQ-3 OKR-3's bands, from an OCR test on about 20 real phone photos — epic-import, before its acceptance.
- Open question: OQ-4 an English–Vietnamese dictionary whose license allows bundling, for offline lookup of any word — epic-word-lookup, before committing to OKR-5 Excellent.
- Open question: OQ-5 import sources besides a book-page photo — epic-import, at its inception.
- Open question: OQ-6 the English–Vietnamese dictionary source — epic-word-lookup, first, since reader, vocabulary and review depend on it.
- Open question: if epic-import picks cloud OCR or epic-word-lookup a keyed dictionary served through an API module, guests (C3) need an API route the spine's `@Public()` rule does not allow — Winston, when either epic picks a server-side path.
- Decision (2026-12-04): Epics adopted from the PRD epic map in names and scope, built in the order Account & sync, Import, Word lookup, Reader, Review, Vocabulary, Differentiator. Three order conflicts remain by choice: Account & sync waits on the Lesson, marked word and Review shapes agreed at Reader's kickoff, and all six epics run in parallel. Keeping the PRD map's order (seven conflicts) was declined.
- Decision (2026-12-04): Epic files carry no whole-epic `after`; cross-epic needs are pinned story to story when each epic is sliced, so Account & sync's mutual needs with Import, Reader and Review never form a ticket cycle.
- Decision (2026-12-04): Beyond the PRD's Needs lines, every writing epic waits on Account & sync for the local database, outbox and `packages/contracts` (spine capability map, AD-1, AD-4, AD-8), and Vocabulary waits on Review because R4's check shows a status change in review.
- Decision (2026-12-04): Account & sync keeps release signing, the per-build API URL and CI deploys (OKR-6); Vocabulary, the lightest epic, owns the Maestro harness and the cross-epic journey tests for UJ-1–UJ-3 (OKR-7); each epic still ships its own tests (C6). Putting all of it under Account & sync was declined to balance the load.
- Decision (2026-12-04): Sally's `ux-system` runs before the first epic is broken into stories.
- Decision (2026-12-04): From Sally's final `ux-system`, epic-vocabulary owns the navigation shell (root and tab layouts) and builds it as its first story with no `after`, carrying the `DESIGN.md` token fixes and word-status colors; after it lands each epic owns only its own routes, and a root or tab layout change needs `EXPERIENCE.md` updated first. epic-import owns the Lessons tab, where the app opens. Settles the navigation shell open question.
- Decision (2026-12-04): Import, Reader, Review and Account & sync wait on Vocabulary's shell story (4.1), accepted as four more order conflicts, as with Account & sync's: 4.1 needs nothing and starts first, so building Vocabulary sixth holds. Their stories pin to 4.1 when each epic is sliced.
- Parked: OKR-1 moderated tester sessions — an initiative-level check run before the demo, owned by no epic (2026-12-04).
