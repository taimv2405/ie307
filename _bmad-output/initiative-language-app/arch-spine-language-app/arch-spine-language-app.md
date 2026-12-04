---
title: "Language App — Architecture Spine"
template: arch-spine
label: "Architecture Spine"
version: 1.0.0
status: final
created: "2026-12-04"
updated: "2026-12-04"
sources:
  - _bmad-output/initiative-language-app/initiative-language-app.md
  - _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md
  - docs/course/huongdan1.md
  - docs/course/huongdan2.md
  - docs/course/huongdan3.md
  - AGENTS.md
  - apps/mobile/AGENTS.md
  - apps/api/AGENTS.md
  - apps/mobile/package.json
  - apps/api/package.json
---

# Language App — Architecture Spine

## Table of Contents

- [Context and inherited invariants](#context-and-inherited-invariants): the OKR bounds to clear, INV-1 to INV-8, conventions ratified from code
- [Coupling radar](#coupling-radar): cross-epic signals from the PRD's saved notes
- [Design paradigm and boundaries](#design-paradigm-and-boundaries): local-first client, thin sync server, who writes which noun
- [AI and probabilistic boundaries](#ai-and-probabilistic-boundaries): text recognition (OCR), the only probabilistic step
- [Invariants and decisions](#invariants-and-decisions): AD-1 to AD-15: device database, IDs, conflicts, sync, sign-out, sign-in, realtime, lookup, reminders, hosting, base form, occurrences
- [Consistency conventions](#consistency-conventions): IDs, time, naming, errors, config, logging, tests
- [Stack](#stack): pinned versions
- [Structural seed and operations](#structural-seed-and-operations): environments, deploy, cost, backups, gates, folders, ERD
- [Contract index](#contract-index): shared contracts, their owners, and where they live
- [Capability map](#capability-map): E01–E07 to modules and ADs
- [Explicitly deferred decisions](#explicitly-deferred-decisions): what waits for each epic, and when to revisit
- [Open questions](#open-questions)

## Context and inherited invariants

Builds under the [Language App initiative](../initiative-language-app.md) and its [PRD](../prd-language-app/prd-language-app.md). No parent enterprise architecture exists, so no `AD-n` is inherited.

**Bounds every decision here must clear** (from the PRD's [OKRs](../prd-language-app/prd-language-app.md#okrs)):

| Key result                                     | Passable                         | Good                          |
| ---------------------------------------------- | -------------------------------- | ----------------------------- |
| Lookup speed (OKR-2), p95, mid-range Android   | ≤ 1.5 s                          | ≤ 0.5 s                       |
| Sync latency (OKR-4), p95, both devices online | ≤ 10 s                           | ≤ 2 s                         |
| Offline loop (OKR-5)                           | Read, mark                       | + review                      |
| Store readiness (OKR-6)                        | Signed Android release runs UJ-1 | Play internal testing         |
| Journey test coverage (OKR-7)                  | Every UJ-1 step, Android         | Every UJ-1–UJ-3 step, Android |
| Reminder reliability (OKR-8), within 5 min     | 8 of 10, Android                 | 10 of 10, Android             |

Unaided loop (OKR-1) and photo import accuracy (OKR-3, provisional) are product measures this spine does not move directly.

**Invariants inherited:** account access (INV-1), data isolation (INV-2), guest first (INV-3), Android (INV-4), every screen's states (INV-5), tests ship with the feature (INV-6), no lost or duplicated data (INV-7), bilingual interface (INV-8). **Shared nouns:** Learner, Lesson, Dictionary entry, Marked word, Review, Settings ([PRD](../prd-language-app/prd-language-app.md#shared-nouns-and-seams)).

**Ratified from the live code** (commit `5984e30`):

| Area         | Convention already in place                                                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repo         | pnpm 12.18.0 workspaces, Turborepo, Node 26; squash-merged PRs with conventional titles                                                                                                                                                         |
| Mobile       | Expo SDK 58 with Continuous Native Generation (no hand-edited `android/` or `ios/`); Expo Router routes in `src/app/`, screens in `src/features/<feature>/`; NativeWind and React Native Reusables; every string through `t()` in `en` and `vi` |
| Mobile state | Zustand stores persisted to MMKV through [`createPersistedStore`](../../../apps/mobile/src/lib/persisted-store.ts), validated with Zod on read; `expo-sqlite` installed, not yet used                                                           |
| Mobile tests | Jest with `jest-expo/android` and React Native Testing Library                                                                                                                                                                                  |
| API          | NestJS 12, ESM only, Vitest, type-aware oxlint, Standard Schema validation; `platform-express` today, `NodeAdapter` planned; a bare scaffold with no database, auth or modules yet                                                              |

## Coupling radar

Swept the PRD's `Saved for this epic` notes (E01, E06) and the first-epic kickoff notes.

| Cross-cutting signal                                                           | Source                                                                                  | Touches                 |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | ----------------------- |
| Records are created on the device, before any account exists and while offline | Guest first (INV-3); E06 note "guest work moves into the account"; offline loop (OKR-5) | E01, E02, E04, E05, E06 |
| Real-time change delivery across a learner's devices                           | E06 note "Realtime is real-time sync"                                                   | Every synced noun       |
| One auth and session model for the API                                         | E06 note "signing in is needed only to sync"; INV-1, INV-2                              | E06, every API route    |
| Marked word shape shared by four epics, agreed sync-ready up front             | PRD first-epic note                                                                     | E02, E04, E05, E06      |
| Lookup contract, a word in and a meaning and pronunciation out                 | PRD first-epic note                                                                     | E03 → E02, E04, E05     |
| Reminders fire from due dates that sync can change                             | UJ-3; reminder reliability (OKR-8)                                                      | E05, E06                |
| A probabilistic step (text recognition) creates lesson text                    | E01 note "import from a photo"                                                          | E01                     |

## Design paradigm and boundaries

**Local-first client, thin sync server.** Each phone holds the learner's data and works fully on its own. The API exists to give the learner an identity and to move changes between their devices. It exposes no create, read, update or delete routes per noun: nouns move only through sync (AD-4).

- **Mobile:** screens live in `src/features/<feature>/` and never import one another (folder boundaries already enforced). Shared modules live in `src/lib/`: `db` (local database, AD-1), `sync` and `auth` (E06), `lookup` (E03).
- **API:** NestJS modules `auth`, `sync` and `health`, over one Postgres database. Tenancy is per learner: the learner ID comes only from the access token (AD-6).
- **Contracts:** `packages/contracts` holds every shape the two apps exchange (AD-8). It depends on neither app.

```mermaid
flowchart LR
  subgraph Mobile["apps/mobile"]
    Screens["features/* screens"] --> DB[("lib/db: SQLite")]
    Screens --> Lookup["lib/lookup"]
    Sync["lib/sync"] --> DB
    Sync --> Auth["lib/auth"]
  end
  subgraph Server["apps/api"]
    SyncM["sync module"] --> PG[("Postgres")]
    AuthM["auth module"] --> PG
    SyncM --> AuthM
  end
  Contracts["packages/contracts"]
  Mobile --> Contracts
  Server --> Contracts
  Sync -->|"HTTPS push and pull"| SyncM
  SyncM -.->|"WebSocket poke"| Sync
  Auth -->|"Google ID token"| AuthM
```

**Who writes which noun**

| Noun                                                | Written on the device by                                                              | Server copy                           |
| --------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------- |
| Learner                                             | E06, at sign-in                                                                       | E06; the only noun the server creates |
| Lesson                                              | E01 creates; deletes are a tombstone                                                  | E06 syncs it                          |
| Marked word                                         | E02 creates; E04 and E05 change its status                                            | E06 syncs it                          |
| Occurrence (a marked word's sentence in one lesson) | E02 inserts; never edited, only removed when the learner corrects a base form (AD-15) | E06 syncs it                          |
| Review                                              | E05 inserts; never edited                                                             | E06 syncs it                          |
| Settings                                            | Existing settings screen (MMKV store)                                                 | E06 syncs it as one document          |
| Dictionary entry                                    | Nobody: reference data, cached locally by E03, never synced                           | None                                  |

**Telemetry:** in-app timing logs through `lib/logger` record lookup time (OKR-2) and sync push-to-pull time (OKR-4) during test sessions. No analytics vendor.

## AI and probabilistic boundaries

Text recognition in photo import (E01) is the only probabilistic step. Dictionary lookup is deterministic.

- OCR output becomes a lesson only through the normal local lesson write (AD-1). It never writes to synced records any other way. Failure leaves the lesson in the PRD's "import failed" state.
- E01 chooses between on-device and cloud OCR (PRD seams). If cloud, a page photo leaves the device: E01 records the service's free quota and a hard spend cap before using it.
- Pre-ship gate: the roughly 20-photo set of real book pages behind photo import accuracy (OKR-3) runs at E01 acceptance.
- If a later epic (E03, E07) adds a language model, the model ID lives in config, not in code, and that epic adds its own spend cap and accuracy check. Deferred until then.

## Invariants and decisions

### AD-1 — The phone works from its own database

- **Binds:** all
- **Prevents:** screens that fetch from the API and break offline (OKR-5, INV-5); two storage paths for one noun.
- **Rule:** Each device keeps the learner's lessons, marked words and reviews in one SQLite database (`expo-sqlite` with Drizzle), with one migration chain in `apps/mobile/src/lib/db/`. Screens read and write only that database and never call the API for synced nouns. Settings stay in the existing MMKV store.
- **Why:** the offline loop (OKR-5) Good band needs read, mark and review with no network.

### AD-2 — The device creates every ID

- **Binds:** E01, E02, E04, E05, E06
- **Prevents:** duplicates when two offline devices create the same thing (INV-7); IDs rewritten when a guest signs in (INV-3).
- **Rule:**
  - IDs are made on the device, never by the server. Lessons and reviews use UUIDv7.
  - A marked word's ID is the UUIDv5 of its base form (AD-14) under one fixed namespace. A learner therefore has at most one marked word per base form, and two devices that mark it offline converge on one record.
  - An occurrence's ID is the UUIDv5 of its marked word ID plus its lesson ID, so there is at most one per lesson (AD-15).
  - The marked word stores its base form as text. The server rejects a marked word whose ID doesn't match its base form.
  - On the server, every synced table is keyed by (learner ID, ID).

### AD-3 — Conflicts: reviews are append-only, everything else is last-writer-wins per field

- **Binds:** every synced noun
- **Prevents:** each epic inventing its own merge rule; lost reviews (INV-7).
- **Rule:**
  - Reviews are inserted, never edited or deleted, so concurrent reviews from two devices all survive.
  - Occurrences are insert-only too, with their own rule (AD-15).
  - Every other field merges last-writer-wins, field by field. Writes are ordered by a hybrid logical clock stamped on the device (from `packages/contracts`), with ties broken by device ID.
  - Deletion is a tombstone flag ordered by the same clock. It beats earlier edits, and a later edit, such as marking the word again, brings the record back. Rows are never physically removed.
- **Why:** only one learner's own devices ever write a record, so per-field last-writer-wins loses nothing a learner would notice, at a fraction of the code of a full merge framework.

### AD-4 — Sync: push, pull, poke over our own API

- **Binds:** E06 builds it; E01, E02, E04 and E05 write through it.
- **Prevents:** epics calling the API ad hoc; a third-party sync service.
- **Rule:**
  - Every local write appends a mutation, with its own ID, to an outbox in the same SQLite transaction.
  - The sync module pushes outbox batches over HTTPS. The server applies each mutation at most once, keyed by mutation ID, and gives every changed row a per-learner, ever-increasing change number.
  - A pull returns the rows changed after the client's cursor, tombstones included.
  - The WebSocket carries only a "changed" poke to the learner's other online devices, which then pull.
  - Settings live in MMKV, outside the SQLite transaction, so they sync as one document. The sync module pushes the whole document, with a clock value per field, whenever it has changed since the last successful push.
  - The client pushes, then pulls, on app start, on return to the foreground, on reconnect, shortly after a local write, and on a poke.
- **Why:** sync latency (OKR-4) Good is ≤ 2 s. One push, one poke and one pull to a Singapore host is about three round trips, well under 1 s, even when Neon has to wake from idle first. [ASSUMPTION: confirmed by timed two-device runs at E06 acceptance]

### AD-5 — The device holds one person's data; guest work joins the account at sign-in

- **Binds:** E06; the local schema of every epic
- **Prevents:** learner IDs written into local rows; a data migration step at sign-in (INV-3).
- **Rule:** Local rows carry no learner ID. As a guest, the outbox keeps growing. On sign-in, the sync module pushes the whole outbox under the account and then pulls. Records merge by AD-2 and AD-3, so a second device's guest work joins the account's data. Sign-out first pushes the outbox. Only when the outbox is empty and the push has succeeded does it clear the local database and synced settings, leaving an empty guest. If the phone is offline or the push fails, sign-out warns the learner and waits; nothing is wiped and there is no forced option (INV-7).

### AD-6 — Sign in with Google; the API issues its own tokens

- **Binds:** E06; every API route
- **Prevents:** a second identity system, identity held by a vendor, passwords and reset emails.
- **Rule:**
  - The app gets a Google ID token from Android's Credential Manager and posts it to the API.
  - The API verifies the token with `@nestjs/authentication` (`JwksClient`, `JwtVerifier`) and keys the learner by Google's `sub`. It then issues its own short-lived access token and a rotating refresh token (`TokenService`).
  - The app keeps tokens only in `expo-secure-store`.
  - A global guard protects every route not marked `@Public()`. Every query takes the learner ID from the token, never from the body or the URL (INV-1, INV-2).
- **Why:** sign-in is one tap for testers, and there is no email delivery or password reset to build.

### AD-7 — Realtime is a WebSocket poke on one API instance

- **Binds:** E06
- **Prevents:** a socket.io client dependency; data travelling outside the pull path.
- **Rule:** `@nestjs/platform-ws` (`WsAdapter`) serves one path. The connection is checked in `verifyClient` with the access token, and the socket carries only pokes and heartbeats. The API runs as a single instance, so pokes fan out in memory. A second instance first needs Postgres `LISTEN/NOTIFY` (deferred).

### AD-8 — One shared contracts package

- **Binds:** all
- **Prevents:** the app and the API drifting on a payload shape.
- **Rule:** `packages/contracts` (a workspace package) holds:
  - the Zod schemas for every API request and response, sync mutation and pulled row;
  - `baseForm` and its table (AD-14), the hybrid logical clock and the ID helpers.

  Both apps import it, and the API validates with these schemas through `StandardSchemaValidationPipe`. It imports nothing from Drizzle, Nest or React Native.

### AD-9 — A marked word carries its meaning

- **Binds:** E02, E03, E04, E05
- **Prevents:** vocabulary and review depending on reaching a dictionary; offline review blocked until a bundled dictionary exists (OQ-4).
- **Rule:** When a word is marked, the reader saves the Vietnamese meaning it showed onto the marked word, and that copy syncs with the word. Vocabulary and review read the saved copy and may refresh it, but never depend on a lookup succeeding. Pronunciation always comes from the phone's text-to-speech.
- **Why:** the offline loop (OKR-5) Good band ("+ review") and UJ-3 step 3 then work without a bundled dictionary.

### AD-10 — Lookup sits behind one device-side function

- **Binds:** E03 owns it; E02, E04 and E05 call it.
- **Prevents:** each screen calling a dictionary its own way; a lookup path that blows the speed band.
- **Rule:** E03 provides `lookup(word)` in `apps/mobile/src/lib/lookup/`, keyed by base form (AD-14). It answers from the device first (a cache or bundled data) and the network second, and caches results in a local table that never syncs. A network hop must keep lookup speed (OKR-2) within the Passable ≤ 1.5 s p95. Good (≤ 0.5 s) needs local hits for common words.

### AD-11 — Reminders are local notifications

- **Binds:** E05; E06 triggers a reschedule after each pull.
- **Prevents:** a server push scheduler and a device-token registry; reminders that need a network.
- **Rule:** E05 schedules reminders on each device with `expo-notifications`, from the local due dates, and reschedules after every review and every completed pull. A tap opens the review screen through an Expo Router deep link. The server sends no push notifications.
- **Why:** reminders fire offline and need no Firebase setup. Whether they come back after a reboot, as reminder reliability (OKR-8) needs, is checked at E05 acceptance.

### AD-12 — Postgres and Drizzle on the server, Drizzle on the phone

- **Binds:** E06; the local schema of every epic
- **Prevents:** two data-access styles in one app, and hand-written SQL migrations alongside generated ones.
- **Rule:** The server uses Postgres 18 through `@nestjs/drizzle` with `pg`. The phone uses Drizzle's `expo-sqlite` driver. Both sides generate migrations with drizzle-kit, and both use the same Drizzle version.

### AD-13 — Hosting: the API on Azure for Students, Postgres on Neon Free, both in Singapore

- **Binds:** E06; operations
- **Prevents:** a sleeping free tier breaking realtime (OKR-4); the database living on a credit that expires.
- **Rule:**
  - The API ships as one stateless container image, configured only through environment variables and storing nothing on the host's disk.
  - It runs always-on in Azure's Southeast Asia (Singapore) region on the team's $100 Azure for Students credit.
  - Postgres 18 runs on Neon's Free plan in AWS Singapore (`aws-ap-southeast-1`).
- **Why:**
  - The team spends $0 in cash and needs no card on the bill.
  - Both services are close to Vietnam.
  - The credit stops at zero, so there is no surprise bill.
  - Each team member can activate their own $100 Azure for Students credit. When one runs out, the stateless container moves to another member's subscription, with Neon untouched. The Student Pack's Heroku credit and Mau stay as further fallbacks.

### AD-14 — The phone computes the base form from a bundled table

- **Binds:** E02 owns it; E03, E04, E05 and E06 rely on it.
- **Prevents:** "ran", "running" and "Run" becoming three marked words; two devices computing different IDs for the same word (INV-7).
- **Rule:**
  - One pure function, `baseForm(token)` in `packages/contracts/src/word/`, runs on the phone. The API never calls it.
  - It applies fixed steps: Unicode NFC, straight apostrophes, lowercase, surrounding punctuation trimmed. It then looks the result up in a bundled table that maps each inflected English form to its candidate base forms, the default first.
  - A form missing from the table is its own base form. No suffix rules guess.
  - The table is pinned data shipped with the app and changes only in a release. Because IDs hash the base form text rather than the table version, a table change alters only future defaults, never existing IDs.
- **Wrong guesses:** for a form with several candidates ("saw": see or saw; "left": leave or left), the default is wrong only some of the time. After marking, the reader shows the base form it used and offers the table's other candidates, plus the word as written, in one tap. Choosing one moves that sentence to the chosen base form (AD-15). It never re-keys or edits the marked word.
- **Why:** a table lookup is deterministic, offline and tiny compared with a part-of-speech tagger. It needs no context, so the same form gives the same default on every device, and the one-tap correction covers the cases where context matters.

### AD-15 — A marked word keeps one sentence per lesson, insert-only

- **Binds:** E02 inserts; E04 and E05 show the sentences; E06 syncs them.
- **Prevents:** sentences lost or duplicated when two devices meet the word offline (INV-7); a marked word depending on a lesson that may be deleted.
- **Rule:**
  - An occurrence is (marked word, lesson, sentence text, the form as written). Its ID follows AD-2, and it stores the sentence text itself, so it survives the lesson's deletion.
  - Occurrences are inserted and never edited. If two devices insert one for the same word and lesson, the server keeps the first it receives, and every device pulls that one.
  - Correcting a base form tombstones that occurrence and inserts one under the chosen base form. The marked word itself is never tombstoned by a correction, so a mark made legitimately on another device survives. Inserting an occurrence whose ID is tombstoned brings it back with its original sentence.
  - A marked word with no live occurrence is hidden from the reader, vocabulary and review. An explicit delete in E04 tombstones the marked word itself.

  This refines the PRD's Marked word, which links to one lesson and sentence. The PRD's [shared nouns](../prd-language-app/prd-language-app.md#shared-nouns-and-seams) need the same change.

## Consistency conventions

| Concern              | Convention                                                                                                                                               |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IDs                  | Strings made on the device: UUIDv7, or UUIDv5 for a marked word and an occurrence (AD-2)                                                                 |
| Time                 | UTC ISO-8601 strings on the wire; integer epoch milliseconds in SQLite; hybrid-logical-clock values only to order writes (AD-3)                          |
| Database names       | Tables plural, columns snake_case (`marked_words.created_at`), through Drizzle's `casing: 'snake_case'` on both sides                                    |
| Code names           | camelCase fields in TypeScript and JSON; kebab-case file names, as in the existing app                                                                   |
| API paths and events | Plural kebab-case path nouns; WebSocket messages use `{ event, data }` with dot-separated event names (`sync.changed`)                                   |
| Errors               | Nest's JSON error body plus a stable snake_case `errorCode`. The app maps `errorCode` to a `t()` key; the API never sends text the learner reads (INV-8) |
| Validation           | Zod schemas from `packages/contracts` at both ends (AD-8)                                                                                                |
| Writes               | Only through the local database and its outbox (AD-1, AD-4)                                                                                              |
| Auth                 | Global guard; `@Public()` only on sign-in, token refresh and health; learner ID from the token only (AD-6)                                               |
| Config               | API: environment variables through `@nestjs/config`, validated at boot. App: `EXPO_PUBLIC_API_URL` set per EAS build profile. No secrets in the app      |
| Logging              | API: Nest `Logger`, JSON in production. App: `lib/logger`. Never log tokens, Google ID tokens or lesson text                                             |
| Screen states        | Every screen renders loading, error and offline (INV-5). Offline means "not synced yet", not an error, because the local database still answers          |
| Tests                | App: Jest and React Native Testing Library. API: Vitest unit tests, plus e2e against a real Postgres. Journeys: Maestro on release builds (OKR-7)        |

## Stack

Versions checked against npm on 2026-12-04. Installed packages keep their current ranges.

| Name                                           | Version                                                                             |
| ---------------------------------------------- | ----------------------------------------------------------------------------------- |
| Node                                           | 26 (`.nvmrc`)                                                                       |
| pnpm, Turborepo                                | 12.18.0, ^2.11                                                                      |
| TypeScript                                     | ~6.0                                                                                |
| Expo SDK, React Native, React                  | 58.1, 0.88.1, 19.3.0                                                                |
| expo-sqlite                                    | ~58.0.18 (installed)                                                                |
| expo-notifications                             | ~58.1.11                                                                            |
| expo-secure-store                              | ~58.0.3                                                                             |
| react-native-mmkv, zustand                     | ^4.3.2, ^5.1.0 (installed)                                                          |
| zod                                            | ^4.6.7 (installed; moves to `packages/contracts`)                                   |
| NestJS (`@nestjs/core` and companion packages) | 12.6.3                                                                              |
| @nestjs/platform-ws                            | 12.6.3                                                                              |
| @nestjs/config                                 | 12.1.1                                                                              |
| @nestjs/authentication                         | 0.1.8                                                                               |
| @nestjs/drizzle                                | 0.0.2                                                                               |
| drizzle-orm, drizzle-kit                       | 0.45.4, 0.31.11 (latest stable; the 1.0 release candidate waits until it is stable) |
| pg                                             | 8.23.1                                                                              |
| PostgreSQL                                     | 18 (Neon's default for new projects)                                                |

Every mobile package is added with `pnpm expo install`. The Android Google sign-in library is E06's pick (deferred).

## Structural seed and operations

**Environments**

| Environment | API                                             | Database                                                        | App build                                                                     |
| ----------- | ----------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Local       | `pnpm dev:api`                                  | One Neon branch per developer, or local Postgres 18 (E06 picks) | EAS `development` profile (dev client)                                        |
| CI          | Started by e2e tests                            | Postgres 18 service container in GitHub Actions                 | None                                                                          |
| Production  | Azure, Southeast Asia, always on, WebSockets on | Neon `main` branch, Singapore                                   | EAS `preview` (APK for testers), `production` (AAB for Play internal testing) |

**Deploy:** on merge to `main`, GitHub Actions builds the API image, runs `drizzle-kit migrate` against Neon as its own step, then deploys to Azure. Migrations never run at API startup.

**Envelope**

- **Load:** about six developers and up to ten outside testers, so one API instance (AD-7). There is no formal uptime target: the API must be up for test sessions and the demo.
- **Health:** a `/health` route that does not touch the database, so it cannot keep Neon awake.
- **Cost:** $0 in cash.
  - Azure for Students: $100 for 12 months, with budget alerts at 50% and 80%. The compute size goes to an open question.
  - Neon Free: about 0.5–1 GB of storage and 100 compute-hours a month. The API's connection pool closes idle connections, so Neon can scale to zero.
- **Backups:** Neon Free can restore to any point in the last 6 hours. A `pg_dump` runs before each demo and release build and is kept in the team's drive. Every device also holds a full copy of its learner's data.
- **Release gotcha:** Google sign-in needs the SHA-1 fingerprints of the EAS upload key and the Play app-signing key registered in Google Cloud before a release build can sign in (OKR-6).

**Verification gates**

- **INV-7 convergence test, in CI:** two simulated devices make random edits while offline, then sync. The edits include marking the same word in different forms, base-form corrections, and sign-out with a failed push. The devices must end up identical, with nothing lost or duplicated.
- **Base-form table tests:** a fixed list of English forms and their expected default base forms (OKR-3's photo set is a good source). It runs in CI, so a table change that shifts a default fails visibly.
- **API e2e tests:** against a real Postgres, covering INV-1 and INV-2 (another learner's token gets nothing).
- **Maestro flows:** run on release builds for every UJ step an epic moves (OKR-7).
- **Photo set:** the photo import accuracy (OKR-3) photo set runs at E01 acceptance.

**Folders**

```
apps/mobile/src/
  features/<feature>/   screens and components, one folder per epic
  lib/db/               SQLite schema, Drizzle migrations, outbox table (AD-1)
  lib/sync/             push, pull, socket (E06)
  lib/auth/             Google sign-in, token store (E06)
  lib/lookup/           lookup(word) and its cache (E03)
apps/api/src/
  auth/  sync/  health/  db/
packages/contracts/src/ Zod schemas, word/ (baseForm and its table), clock, ID helpers (AD-8)
```

**Server entities** (names and relationships only; columns belong to E06's epic design)

```mermaid
erDiagram
  LEARNER ||--o{ IDENTITY : "signs in with"
  LEARNER ||--o{ LESSON : owns
  LEARNER ||--o{ MARKED_WORD : owns
  LEARNER ||--o{ REVIEW : owns
  LEARNER ||--|| SETTINGS : has
  LEARNER ||--o{ APPLIED_MUTATION : "pushed"
  MARKED_WORD ||--o{ OCCURRENCE : "met in"
  LESSON ||--o{ OCCURRENCE : "one per marked word"
  MARKED_WORD ||--o{ REVIEW : "reviewed in"
```

## Contract index

These are planned locations. None exists yet.

| Contract                                                 | Status                         | Owning epic   | Canonical path                                    |
| -------------------------------------------------------- | ------------------------------ | ------------- | ------------------------------------------------- |
| Sync protocol: push, pull, poke, mutation and row shapes | Not started                    | E06           | `packages/contracts/src/sync/`                    |
| Marked word and occurrence shapes                        | Agreed at E02 kickoff with E06 | E02           | `packages/contracts/src/marked-word.ts`           |
| `baseForm(token)` and its table                          | Not started                    | E02, with E03 | `packages/contracts/src/word/`                    |
| Lookup: a word in, a meaning out                         | Agreed at E02 kickoff with E03 | E03           | `apps/mobile/src/lib/lookup/`                     |
| Lesson shape                                             | Not started                    | E01           | `packages/contracts/src/lesson.ts`                |
| Review shape                                             | Not started                    | E05           | `packages/contracts/src/review.ts`                |
| Sign-in and token refresh                                | Not started                    | E06           | `packages/contracts/src/auth.ts`                  |
| Settings document                                        | Not started                    | E06           | `packages/contracts/src/settings.ts`              |
| Review deep link                                         | Not started                    | E05           | An Expo Router route under `apps/mobile/src/app/` |

## Capability map

| Epic               | Lives in                                                                      | Governed by                           |
| ------------------ | ----------------------------------------------------------------------------- | ------------------------------------- |
| E01 Import         | `features/import`; OCR on the device or through an API module (E01 decides)   | AD-1, AD-2, AD-4, AI boundaries       |
| E02 Reader         | `features/reader`; `packages/contracts/src/word/`                             | AD-1, AD-2, AD-9, AD-10, AD-14, AD-15 |
| E03 Word lookup    | `lib/lookup`; an API module only if a network source needs a server-side key  | AD-10, AD-14                          |
| E04 Vocabulary     | `features/vocabulary`                                                         | AD-1, AD-3, AD-9, AD-15               |
| E05 Review         | `features/review`, reminders                                                  | AD-1, AD-3, AD-9, AD-11, AD-15        |
| E06 Account & sync | `lib/sync`, `lib/auth`, `lib/db`; API `auth` and `sync`; `packages/contracts` | AD-2 to AD-8, AD-12, AD-13            |
| E07 Differentiator | Not decided                                                                   | Every AD applies                      |

## Explicitly deferred decisions

| Decision                                                                                                                                          | Owner           | Revisit when                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------ |
| OCR engine, on the device or in the cloud                                                                                                         | E01             | E01 inception                                    |
| Whether the source photo syncs (for now it stays on the device that took it)                                                                      | E01             | A learner needs the photo on another device      |
| Dictionary source and bundling (OQ-6, OQ-4)                                                                                                       | E03             | First in E03                                     |
| Marked word fields beyond identity, base form, occurrences and meaning copy                                                                       | E02 with E06    | E02 kickoff                                      |
| Source of the base-form table: a license that allows bundling, and its size in the app                                                            | E02 with E03    | E02 inception                                    |
| How the reader splits text into tappable tokens, and when an occurrence is added (on tap, or whenever an already-marked word appears in a lesson) | E02             | E02 inception                                    |
| Review scheduling algorithm                                                                                                                       | E05             | E05 inception                                    |
| Table columns, mutation payloads, outbox compaction, cursor format                                                                                | E06 epic design | E06 kickoff                                      |
| Android Google sign-in client library                                                                                                             | E06             | E06 start                                        |
| Moving the API to `NodeAdapter` (planned in [apps/api/AGENTS.md](../../../apps/api/AGENTS.md))                                                    | E06             | Only once `WsAdapter` is verified on it          |
| Fan-out across instances through Postgres `LISTEN/NOTIFY`                                                                                         | E06             | Before running a second API instance             |
| Sign in with Apple (from memory: App Store rule for apps with Google sign-in)                                                                     | E06             | Before an App Store submission (OKR-6 Excellent) |
| In-app account deletion (from memory: a Google Play rule for apps with accounts)                                                                  | E06             | Before a public Play listing                     |
| Moving the API to the next team member's Azure for Students subscription                                                                          | E06             | 80% of the current credit used, or 12 months     |

## Open questions

- **Azure compute size and monthly cost** in Southeast Asia: App Service B1 versus Container Apps with one always-on replica, priced in the Azure calculator so the $100 lasts through the demo. The E06 owner answers before the first deploy.
- **PRD updates:**
  - The Marked word noun becomes one marked word per base form, with one sentence per lesson (AD-14, AD-15).
  - Hosting (OQ-7) is settled by AD-13, and the sign-in seam by AD-6.

  John (PM) updates the PRD before the E02 kickoff.
