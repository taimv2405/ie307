---
title: "Language App"
template: prd
label: "Initiative PRD"
version: 1.4.0
status: final
created: "2026-12-04"
updated: "2026-12-04"
sources:
  - docs/course/huongdan1.md
  - docs/course/huongdan2.md
  - docs/course/huongdan3.md
  - AGENTS.md
  - apps/mobile/AGENTS.md
  - apps/api/AGENTS.md
  - _bmad-output/initiative-language-app/arch-spine-language-app/arch-spine-language-app.md
---

# Language App

## Table of Contents

- [Problem and users](#problem-and-users): the need, who it serves, the unmet need left to the differentiator
- [OKRs](#okrs): three objectives, OKR-1 to OKR-8 with Passable, Good and Excellent bands, counter-metrics
- [Scope and non-goals](#scope-and-non-goals): in now, not now, never; Android first, iOS as the stretch
- [Invariants](#invariants): INV-1 to INV-8, the rules every epic inherits
- [Shared nouns and seams](#shared-nouns-and-seams): learner, lesson, dictionary entry, marked word, review, settings; outside systems
- [Journeys](#journeys): UJ-1 photo to review, UJ-2 second device, UJ-3 review reminder
- [Epic map](#epic-map): E01 to E07, the first epic and the least certain one
- [Deferred decisions and risks](#deferred-decisions-and-risks): OQ-1 to OQ-7, risks to the whole

## Problem and users

Read by the six-person IE307 team and the coding agents that build each epic. Builds on the course requirements and grading criteria ([huongdan1](../../../docs/course/huongdan1.md), [huongdan2](../../../docs/course/huongdan2.md), [huongdan3](../../../docs/course/huongdan3.md)) and the existing app in `apps/mobile` and `apps/api`.

- The product is defined by the need it serves, not narrowed to one learner segment.
- The need: people who want to learn from content they import themselves.
- What they can't get today is part of the differentiator and stays open until it is chosen (OQ-1).

## OKRs

Success means scoring well on the course grading criteria ([huongdan2](../../../docs/course/huongdan2.md), [huongdan3](../../../docs/course/huongdan3.md)), judged by the instructor. The key results below turn those criteria into measures. Bands are starting points, to be revisited as epics land.

**O1 — A learner turns content they chose into words they've reviewed, without help.** Grading criteria: practicality (1), UX (6).

| ID    | Key result                                                                                                                        | Today     | Passable                | Good                    | Excellent                   | How measured, when read                                                                       | Epics    |
| ----- | --------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------- | ----------------------- | --------------------------- | --------------------------------------------------------------------------------------------- | -------- |
| OKR-1 | **Unaided loop:** testers, classmates from other teams in the course, who finish UJ-1 on their first try without help             | Not built | 3 of 5                  | 5 of 5                  | 9 of 10                     | Moderated test sessions, before the demo                                                      | E01–E05  |
| OKR-2 | **Lookup speed:** from tapping a word to seeing its Vietnamese meaning with pronunciation ready, p95 on a mid-range Android phone | Not built | ≤ 1.5 s                 | ≤ 0.5 s                 | ≤ 0.2 s, offline too (OQ-4) | In-app timing logs during test sessions                                                       | E02, E03 |
| OKR-3 | **Photo import accuracy:** words on a book-page photo read correctly                                                              | Not built | 90% [provisional, OQ-3] | 97% [provisional, OQ-3] | 99% [provisional, OQ-3]     | About 20 real phone photos of book pages checked against typed transcripts, at E01 acceptance | E01      |

**O2 — It is a real phone app on Android, online or offline, with iOS as the stretch.** Grading criteria: mobile-first (2), cross-platform (3; the instructor accepts one platform, and both earn more), UX (6), release build.

| ID    | Key result                                                                                                                   | Today             | Passable                                 | Good                             | Excellent                                                                                                           | How measured, when read                                                    | Epics   |
| ----- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------- | ---------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------- |
| OKR-4 | **Sync latency:** a mark made on one device shows on another online device, p95                                              | Not built         | ≤ 10 s                                   | ≤ 2 s                            | ≤ 0.5 s                                                                                                             | Timed two-device runs, at E06 acceptance and before the demo               | E06     |
| OKR-5 | **Offline loop:** steps that work with no network, out of read, mark, look up and review                                     | Not built         | Read, mark                               | + review                         | + look up any word (needs a bundled dictionary, OQ-4)                                                               | Maestro flows in airplane mode                                             | E02–E06 |
| OKR-6 | **Store readiness**                                                                                                          | Debug builds only | A signed Android release build runs UJ-1 | Android in Play internal testing | Approved for public listing on at least one store, and iOS in TestFlight (the instructor helps with store accounts) | EAS build and submit status, before the demo                               | All     |
| OKR-8 | **Reminder reliability:** reminders that arrive within 5 minutes of their scheduled time and open the due review when tapped | Not built         | 8 of 10 test reminders, Android          | 10 of 10, Android                | 10 of 10 on Android and iOS, including after the app was closed and the phone restarted                             | Scheduled test runs on real devices, at E05 acceptance and before the demo | E05     |

**O3 — Proven complete by automated tests.** Grading criterion: completeness (7).

| ID    | Key result                                                                             | Today        | Passable                 | Good                          | Excellent                                                      | How measured, when read                           | Epics |
| ----- | -------------------------------------------------------------------------------------- | ------------ | ------------------------ | ----------------------------- | -------------------------------------------------------------- | ------------------------------------------------- | ----- |
| OKR-7 | **Journey test coverage:** UJ steps covered by passing Maestro flows on release builds | No e2e flows | Every UJ-1 step, Android | Every UJ-1–UJ-3 step, Android | Every UJ-1–UJ-3 step on Android and iOS, run in CI on every PR | Maestro and CI reports, at each epic's acceptance | All   |

**Counter-metrics**

- **Meaning accuracy** keeps lookup speed (OKR-2) honest: a fast but wrong meaning counts as a miss.
- **No lost or duplicated data (INV-7)** keeps sync latency (OKR-4) and the offline loop (OKR-5) honest.
- **Real pages only** keeps photo import accuracy (OKR-3) honest: the photos are of real book pages taken by phone, not clean scans.
- **No retries** keeps journey test coverage (OKR-7) honest: a flow that passes only on retry counts as failing.

Technical depth (criterion 4) is carried by INV-1 (auth), sync latency (OKR-4, realtime), reminder reliability (OKR-8, notifications) and photo import accuracy (OKR-3, data processing), on the API and database E06 syncs to. Creativity (criterion 5) has no key result until the differentiator is chosen (OQ-2).

## Scope and non-goals

- Team: six people. Work is split vertically: each person owns whole features end to end, mobile and API, not a layer. No deadline constraint.
- No fixed limit on scope.

**In now**

- The epics E01–E06 in the [Epic map](#epic-map), plus the E07 slot.
- Learners study English, and word meanings are shown in Vietnamese.
- Android. iOS is a stretch: the instructor accepts one platform, and running well on both earns more ([huongdan2](../../../docs/course/huongdan2.md), criterion 3).
- Kept from the existing app: theme picker, saved settings, English and Vietnamese interface, landscape and safe-area layouts, 48dp touch targets.

**Not now**

- Anything outside the current epics. It can be added later, especially once the differentiator is picked.
- The differentiator itself: its slot is kept, and the base feature set must not box it in.

**Never**

- Nothing. By decision, no idea is ruled out for good.

## Invariants

- **INV-1 — Account access:** the API reads or changes a learner's synced lessons, marks and review history only for that learner, signed in, and rejects every other request for them.
- **INV-2 — Data isolation:** a learner can see and change only their own lessons, marks and review history, never another learner's.
- **INV-3 — Guest first:** import, read, mark and review work without an account. Signing in is needed only to sync across devices, and on sign-in everything done as a guest moves into the account.
- **INV-4 — Android:** every feature runs on Android (course criterion 3). iOS is a stretch, not a rule: it sits in the Excellent bands of OKR-6, OKR-7 and OKR-8.
- **INV-5 — Every screen's states:** every screen handles loading, error and offline states (course criterion 6).
- **INV-6 — Tests ship with the feature:** every feature ships with its tests (course criterion 7).
- **INV-7 — No lost or duplicated data:** a learner's lessons, marks and review history are never lost or duplicated, including changes made offline.
- **INV-8 — Bilingual interface:** all interface text is in English and Vietnamese, as [apps/mobile/AGENTS.md](../../../apps/mobile/AGENTS.md) already requires.

## Shared nouns and seams

| Noun                 | What it is                                                                                                                                                                                                                                                                                          | Major states                             | Record held by                                    | Epics              |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------- | ------------------ |
| **Learner**          | A person using the app                                                                                                                                                                                                                                                                              | Guest, signed in                         | Device while a guest; API database once signed in | E06, all           |
| **Lesson**           | Imported content the learner reads                                                                                                                                                                                                                                                                  | Importing, ready, import failed, deleted | Device; API database once synced                  | E01, E02, E06      |
| **Dictionary entry** | An English word with its Vietnamese meaning; the phone's text-to-speech speaks it                                                                                                                                                                                                                   | None: reference data                     | Dictionary source (OQ-6)                          | E02, E03, E05      |
| **Marked word**      | A word the learner marked as unknown. There is one per base form, so "ran" and "running" are one marked word, and it keeps one sentence for each lesson it was marked in (AD-14, AD-15 in the [architecture spine](../arch-spine-language-app/arch-spine-language-app.md#invariants-and-decisions)) | Unknown, learning, known                 | Device; API database once synced                  | E02, E04, E05, E06 |
| **Review**           | One review of a marked word: when, and how the learner did; sets when it is next due                                                                                                                                                                                                                | Due, done                                | Device; API database once synced                  | E05, E04, E06      |
| **Settings**         | The learner's app settings, such as theme and interface language                                                                                                                                                                                                                                    | None                                     | Device; API database once synced                  | Existing app, E06  |

```mermaid
erDiagram
  LEARNER ||--o{ LESSON : imports
  LEARNER ||--o{ MARKED_WORD : marks
  LESSON }o--o{ MARKED_WORD : "marked in, one sentence per lesson"
  MARKED_WORD }o--|| DICTIONARY_ENTRY : "looked up as"
  MARKED_WORD ||--o{ REVIEW : "reviewed in"
  LEARNER ||--|| SETTINGS : has
```

Several epics move a marked word between its states. E05 decides when reviews move it.

```mermaid
stateDiagram-v2
  [*] --> Unknown: marked in the reader (E02)
  Unknown --> Learning: review (E05) or by hand (E04)
  Learning --> Known: review (E05) or by hand (E04)
  Known --> Learning: review (E05) or by hand (E04)
  Learning --> Unknown: review (E05) or by hand (E04)
```

**Seams**

| System                 | What crosses                                       | Other side owned by                                              | Decided in                                              |
| ---------------------- | -------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------- |
| Text recognition (OCR) | Page photo in, text out                            | On-device library or cloud service, not chosen                   | E01                                                     |
| Dictionary source      | English word in, Vietnamese meaning out            | Third-party dictionary, not chosen (OQ-6; bundling, OQ-4)        | E03                                                     |
| Speech                 | Word in, spoken pronunciation out                  | The phone's text-to-speech (Apple, Google)                       | E03                                                     |
| OS notifications       | Scheduled reminder out; a tap opens the due review | Apple and Google                                                 | E05                                                     |
| Sign-in                | Learner identity                                   | Google; the API issues its own tokens                            | Settled by the architecture spine (AD-6); E06 builds it |
| App stores and EAS     | Release builds and store submissions               | Apple, Google and Expo; the instructor helps with store accounts | All                                                     |

```mermaid
flowchart LR
  App[Mobile app] <-->|accounts, real-time sync| API[apps/api and its database]
  App -->|page photo| OCR[Text recognition]
  App -->|word| Dict[Dictionary source]
  API -.->|word| Dict
  App -->|word| TTS[Speech]
  App -->|scheduled reminder| OS[OS notifications]
  App -->|release builds| Stores[App stores via EAS]
```

## Journeys

Core loop: import content → read → mark unknown words → review them later.

- Marking an unknown word also shows information about it, such as its meaning and pronunciation, so the learner can keep reading. Marking alone is not enough.

**UJ-1 — Learn the words in content I chose.** Tai starts with a page from an English book and ends up reviewing the words on it they didn't know.

| Step | Capability                                                                          | Epic     |
| ---- | ----------------------------------------------------------------------------------- | -------- |
| 1    | Takes a photo of the page, and it becomes a lesson                                  | E01      |
| 2    | Reads the lesson                                                                    | E02      |
| 3    | Marks an unknown word, sees its Vietnamese meaning and pronunciation, keeps reading | E02, E03 |
| 4    | The word joins their vocabulary                                                     | E04      |
| 5    | Later, is reminded and reviews the words that are due                               | E05      |
| —    | Lessons and words are on their other devices in real time                           | E06      |

**UJ-2 — Pick up on another device.** Tai marks words on their phone, then opens the app on a second phone or tablet and carries on where they left off.

```mermaid
flowchart LR
  A[Phone: Tai marks words while reading] -->|real-time sync| S[(Tai's account)]
  S -->|real-time sync| B[Tablet: same lessons, marks and review progress]
  B --> C[Tai keeps reading or reviewing]
```

| Step | Capability                                                          | Epic     |
| ---- | ------------------------------------------------------------------- | -------- |
| 1    | Reads and marks words on the phone                                  | E02, E04 |
| 2    | Signs in on a second device                                         | E06      |
| 3    | Lessons, marked words and review progress appear there in real time | E06      |
| 4    | Changes made while a device was offline arrive once it reconnects   | E06      |
| 5    | Continues reading or reviewing on the second device                 | E02, E05 |

**UJ-3 — Come back from a review reminder.** Tai gets a reminder that words are due and goes straight into reviewing them.

| Step | Capability                                                                         | Epic     |
| ---- | ---------------------------------------------------------------------------------- | -------- |
| 1    | Receives a reminder that words are due for review                                  | E05      |
| 2    | Taps it and lands directly in review                                               | E05      |
| 3    | Reviews the due words with their meaning and pronunciation, and the schedule moves | E05, E03 |

## Epic map

### E01 — Import

Turns content into a lesson the learner can read, starting with a photo of a book page.

- Done when: a phone photo of a real English book page becomes a readable lesson.
- Moves: unaided loop (OKR-1), photo import accuracy (OKR-3).
- Needs: nothing from other epics to start; the Lesson it creates is read by E02 and synced by E06.

Saved for this epic:

- Import from a photo of a page from an English book (UJ-1).

### E02 — Reader

Lets the learner read a lesson, tap a word to mark it unknown, and see its meaning and pronunciation without leaving the page.

- Done when: tapping an unmarked word in a lesson marks it unknown, with its lesson and sentence, and shows its Vietnamese meaning and pronunciation while the reader keeps its place.
- Moves: unaided loop (OKR-1), lookup speed (OKR-2), offline loop (OKR-5).
- Needs: lessons from E01 and lookups from E03; creates the Marked word that E04, E05 and E06 share.

### E03 — Word lookup

Gives the Vietnamese meaning and English pronunciation for any English word, to the reader and to review.

- Done when: a sample of common English words each return a correct Vietnamese meaning and play their pronunciation.
- Moves: lookup speed (OKR-2), offline loop (OKR-5, Excellent band).
- Needs: nothing from other epics; a dictionary source for meanings (OQ-6). Pronunciation comes from the phone's text-to-speech.

### E04 — Vocabulary

Puts all of the learner's marked words in one place, to browse, search, edit and change status, each with every lesson and sentence it was marked in.

- Done when: a word marked in the reader appears here with every lesson and sentence it was marked in, and a status changed here shows in the reader and in review.
- Moves: unaided loop (OKR-1).
- Needs: marked words from E02 and lookups from E03.

### E05 — Review

Schedules review of marked words, shows each with its meaning, pronunciation and sentence, and reminds the learner when reviews are due.

- Done when: a word marked today comes due, its reminder arrives, tapping it opens the review, and reviewing it moves its schedule.
- Moves: unaided loop (OKR-1), offline loop (OKR-5), reminder reliability (OKR-8).
- Needs: marked words from E02 and lookups from E03.

### E06 — Account & sync

Lets the learner sign in, moves their guest work into the account, and keeps lessons, marked words, reviews and settings in sync across devices in real time and through offline periods.

- Done when: UJ-2 passes: a word marked on one device shows on another within the sync latency band, and offline edits arrive with nothing lost or duplicated.
- Moves: sync latency (OKR-4), offline loop (OKR-5).
- Needs: the shapes of the shared nouns from E01, E02 and E05, kept sync-ready from the start.

Saved for this epic:

- Realtime is real-time sync across devices.
- Signing in is needed only to sync; on sign-in, everything done as a guest moves into the account (INV-3).

### E07 — Differentiator

Reserved slot, empty until the differentiator is chosen.

- Settles: the unmet need (OQ-1) and the creativity key result (OQ-2).
- Needs: the base loop from E01–E05, which must not box it in.

**First epic:** E02 Reader, with E06 in its kickoff. All six epics run in parallel, one per person; Reader goes first only in settling the marked word's shape, because four epics share it and a sync-ready shape agreed up front keeps INV-7 from being cornered later. The same kickoff agrees the lookup contract with E03.

**Least certain:** E03 Word lookup. There is no English–Vietnamese dictionary source yet (OQ-6), and E02, E04 and E05 all depend on it.

## Deferred decisions and risks

| ID   | Decision or question                                                                                                                                          | Settled by                                | Needed by                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------- |
| OQ-1 | **The unmet need:** what learners who import their own content can't get today, the gap the course report must name                                           | E07 Differentiator                        | Before the report's gap statement is written                                       |
| OQ-2 | **Creativity key result:** how the differentiator is measured                                                                                                 | E07 Differentiator                        | When the differentiator is chosen                                                  |
| OQ-3 | **Photo import bands:** set OKR-3's bands from an OCR test on about 20 real phone photos of book pages                                                        | E01 Import                                | Before E01 acceptance                                                              |
| OQ-4 | **Bundled dictionary:** an English–Vietnamese dictionary whose license allows bundling it in the app, needed for offline lookup of any word (OKR-5 Excellent) | E03 Word lookup                           | Before committing to offline lookup of any word                                    |
| OQ-5 | **Other import sources:** which sources besides a book-page photo, such as pasted text, a link or a file                                                      | E01 Import                                | At E01 inception                                                                   |
| OQ-6 | **Dictionary source:** an English–Vietnamese dictionary source for meanings, online or bundled                                                                | E03 Word lookup                           | First in E03, since E02, E04 and E05 depend on it                                  |
| OQ-7 | **Hosting:** a public host for the API and database. **Settled:** the API on Azure for Students and Postgres on Neon Free, both in Singapore                  | Settled by the architecture spine (AD-13) | The first outside-tester session or the first release build, whichever comes first |

**Risks to the whole**

| Risk                                                                                                           | What is being done                                                                                                                                                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| No English–Vietnamese dictionary source yet (OQ-6); Reader, Vocabulary and Review all depend on it             | Word lookup settles the source first. Reader's kickoff agrees the lookup contract (a word in, a meaning and pronunciation out), and the other epics build against sample data until Word lookup delivers. Pronunciation comes from the phone's text-to-speech, so the dictionary only has to supply meanings |
| No public host yet for the API and database, which UJ-2, outside testers and the release build all need (OQ-7) | Settled by the architecture spine (AD-13); the host must be up before the first outside-tester session or release build                                                                                                                                                                                      |
| Sync touches every shared noun, so a shape agreed late could break INV-7                                       | Account & sync joins Reader's kickoff to settle the marked word's shape first                                                                                                                                                                                                                                |
| Creativity (criterion 5) and the report's gap statement depend on a differentiator not yet chosen              | E07 keeps a named slot; the base loop must not box it in (OQ-1, OQ-2)                                                                                                                                                                                                                                        |
