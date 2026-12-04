---
name: Language App
status: final
sources:
  - ../prd-language-app/prd-language-app.md
  - ../arch-spine-language-app/arch-spine-language-app.md
  - ../initiative-language-app.md
updated: "2026-12-04"
---

# Language App — Experience Spine

## Foundation

Android phone first, portrait and landscape, with a tablet in UJ-2; iOS is a stretch with the same structure (INV-4). Built on Expo Router, NativeWind and React Native Reusables; [DESIGN.md](DESIGN.md) holds the visual tokens and this file holds structure and behavior. Each epic's `ux-epic` inherits both and adds its own screens. Mockups illustrate; this file and `DESIGN.md` win on any conflict.

Kept from the existing app (initiative Boundaries): theme picker, saved settings, English and Vietnamese interface, landscape and safe-area layouts, 48dp touch targets.

## Information Architecture

Four bottom tabs. Lessons is where the app opens. Everything that is a task (import, reading, a review session, a word's detail) opens full screen above the tabs and returns to the tab it came from.

| Surface            | URL               | Reached from                                                | Owner                                                 |
| ------------------ | ----------------- | ----------------------------------------------------------- | ----------------------------------------------------- |
| **Lessons** (tab)  | `/`               | App start; tab                                              | epic-import                                           |
| **Words** (tab)    | `/words`          | Tab                                                         | epic-vocabulary                                       |
| **Review** (tab)   | `/review`         | Tab                                                         | epic-review                                           |
| **Settings** (tab) | `/settings`       | Tab                                                         | Existing screen; Account section by epic-account-sync |
| Import             | `/import`         | Lessons import button                                       | epic-import                                           |
| Reader             | `/lessons/[id]`   | A lesson card                                               | epic-reader                                           |
| Word detail        | `/words/[id]`     | A word card                                                 | epic-vocabulary                                       |
| Review session     | `/review/session` | Review tab; a reminder (deep link `ie307://review/session`) | epic-review                                           |

```mermaid
flowchart TD
  Start([App start]) --> L
  subgraph Tabs["Bottom tabs"]
    L[Lessons] --- W[Words] --- R[Review] --- S[Settings]
  end
  L -->|import button| I[Import]
  L -->|lesson card| RD[Reader]
  RD -->|tap a word| MS[[Meaning sheet]]
  W -->|word card| WD[Word detail]
  R -->|start| RS[Review session]
  N([Reminder tap]) --> RS
  S --> AC[Account section: sign in, sync, sign out]
```

- Settings keeps its URL (`/settings`): the existing screen moves into the tab group unchanged. The current Home screen and its settings button go away; Lessons replaces Home.
- A differentiator tab (E07), if it needs one, is the fifth and last; Android's bottom bar holds no more.
- At most one overlay at a time: the meaning sheet, a confirmation dialog or a select. No sheet over a sheet.

→ Composition reference: [mockups/shell.html](mockups/shell.html). This spine wins on conflict.

## Navigation Shell

Settles the open question from the initiative's Notes. **epic-vocabulary owns the shell** (decided 2026-12-04): the root `apps/mobile/src/app/_layout.tsx` and the tab layout.

- **Shell story**, epic-vocabulary's first, with no `after`, so every other epic can build on it early:
  - Tab layout with the four tabs, their icons, labels, and the Review due badge, fed by a stub count until epic-review provides the real one.
  - Placeholder Lessons, Words and Review screens showing their empty states from [State Patterns](#state-patterns).
  - The settings route moved into the tab group; `features/home` removed.
  - `nav.*` and `common.*` translation keys in `en` and `vi`.
  - Stable test IDs `tab-lessons`, `tab-words`, `tab-review`, `tab-settings` for the Maestro journeys.
  - The token changes from [DESIGN.md](DESIGN.md#colors), in `global.css`, `lib/theme/index.ts` and the splash colors in `app.json`. Decided (2026-12-04): they ride with the shell story, so the word-status tokens exist before Reader needs them.
- **After the shell lands**, each epic owns only its own route files, the ones listed in [Information Architecture](#information-architecture), and its `features/<feature>/` folder. Changing the root or tab layout (adding a tab, changing tab behavior or the header pattern) needs an update to this file first, then the shell owner's review.
- **Native or JS tabs** is the shell story's call, as long as the tab bar in [DESIGN.md](DESIGN.md#components) holds.

## Voice and Tone

UI microcopy only. Every string goes through `t()`, with both `en` and `vi` (INV-8). The app never shows text from the API; it maps `errorCode` to a `t()` key (spine conventions).

- Short, complete sentences. Say what happened, what is safe, and what to do next, in that order.
- Calm. No exclamation marks, no blame ("you failed to…"), no jargon: never "OCR", "sync conflict", "base form", "network error", "outbox", "token".
- Vietnamese addresses the learner as "bạn", polite and plain, and avoids English where a common Vietnamese word exists.
- Button labels name the action ("Delete lesson", "Xóa bài học"), never "OK" or "Yes".

**Terms**, so six people write the same word:

| Concept               | English                       | Vietnamese                     |
| --------------------- | ----------------------------- | ------------------------------ |
| Lesson                | lesson                        | bài học                        |
| Import (button)       | Import                        | Thêm bài                       |
| Marked word           | word                          | từ                             |
| Words tab             | Words                         | Từ vựng                        |
| Mark                  | mark                          | đánh dấu                       |
| Status                | Unknown · Learning · Known    | Chưa biết · Đang học · Đã biết |
| Review (tab, session) | Review                        | Ôn tập                         |
| Due                   | due                           | đến hạn                        |
| Meaning               | meaning                       | nghĩa                          |
| Listen                | Listen                        | Nghe                           |
| Sentence              | sentence                      | câu                            |
| Sync                  | sync                          | đồng bộ                        |
| Sign in / Sign out    | Sign in / Sign out            | Đăng nhập / Đăng xuất          |
| Not signed in         | not signed in (never "guest") | chưa đăng nhập                 |

**Microcopy patterns**:

| Moment           | English                                                                                 | Vietnamese                                                                                       |
| ---------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Lessons empty    | No lessons yet. Take a photo of a book page to make your first one.                     | Chưa có bài học nào. Chụp ảnh một trang sách để tạo bài học đầu tiên.                            |
| Words empty      | No words yet. Tap a word while reading to save it here.                                 | Chưa có từ nào. Chạm vào một từ khi đọc để lưu vào đây.                                          |
| Review empty     | Nothing to review. Words you mark while reading show up here when they're due.          | Chưa có từ cần ôn. Các từ bạn đánh dấu khi đọc sẽ xuất hiện ở đây khi đến hạn.                   |
| All caught up    | All caught up. Next review `{time}`.                                                    | Đã ôn xong. Lần ôn tiếp theo: `{time}`.                                                          |
| Import failed    | Couldn't read this photo. · Try again                                                   | Không đọc được ảnh này. · Thử lại                                                                |
| Word marked      | Marked as unknown · Undo                                                                | Đã đánh dấu là chưa biết · Hoàn tác                                                              |
| Meaning offline  | You're offline, so the meaning can't load. The word is saved.                           | Bạn đang ngoại tuyến nên chưa tải được nghĩa. Từ này đã được lưu.                                |
| Changes waiting  | Saved on this phone. Syncs when you're online.                                          | Đã lưu trên máy. Sẽ đồng bộ khi có mạng.                                                         |
| Sign-out blocked | Can't sign out yet. Some changes haven't synced. Connect to the internet and try again. | Chưa thể đăng xuất. Một số thay đổi chưa được đồng bộ. Hãy kết nối mạng rồi thử lại.             |
| Camera off       | Camera access is off. Turn it on in Settings to photograph a page. · Open settings      | Ứng dụng chưa có quyền dùng camera. Hãy bật quyền trong Cài đặt để chụp trang sách. · Mở cài đặt |
| Fallback error   | Something went wrong. Try again.                                                        | Đã xảy ra lỗi. Vui lòng thử lại.                                                                 |

Translation keys are namespaced by owner: `nav.*` and `common.*` (shell), `lessons.*` and `import.*` (Import), `reader.*` (Reader), `lookup.*` (Word lookup), `words.*` (Vocabulary), `review.*` (Review), `account.*` (Account & sync), `settings.*` (existing). Shared words such as Retry, Cancel, Undo and Open settings live once in `common.*`.

## Component Patterns

Behavior only; visual specs are in [DESIGN.md](DESIGN.md#components).

| Component           | Used in                                            | Rules                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tab bar             | Shell                                              | Switching tabs keeps each tab's scroll position and search text. Tapping the active tab scrolls it to the top. Hidden on full-screen tasks.                                                                                                                                                                                                                                                                 |
| Due badge           | Review tab                                         | Count of due words from the local database; updates after every review and every completed pull. Hidden at zero.                                                                                                                                                                                                                                                                                            |
| Import button       | Lessons                                            | Opens Import. Visible on Lessons only.                                                                                                                                                                                                                                                                                                                                                                      |
| List card           | Lessons, Words                                     | Tap opens it. No swipe-only or long-press-only actions: delete lives in the opened screen's menu. A card shows its own in-progress or failed state.                                                                                                                                                                                                                                                         |
| Word in the reader  | Reader                                             | Tapping an unmarked word marks it unknown and opens the meaning sheet. Tapping a marked word opens the sheet without changing its status. Status changes by hand happen in Words (E04).                                                                                                                                                                                                                     |
| Meaning sheet       | Reader; reused by Words and Review if they want it | Opens at once with the headword; the meaning fills in when lookup answers (OKR-2 times this). Never covers the tapped word: the reader scrolls it above the sheet. The page behind stays scrollable; tapping another word switches the sheet to it. Closes on swipe down, back, or tapping outside the text. Right after a mark it offers Undo and the "saved as" choice (AD-14); the details are Reader's. |
| Speak button        | Meaning sheet, Word detail, Review                 | Speaks the English word with the phone's text-to-speech; a second tap stops it. With no English voice installed it is disabled and says why.                                                                                                                                                                                                                                                                |
| Status line         | Lessons, Words; Settings → Account                 | Shown only when signed in and there is something to say: changes waiting, or a sync that keeps failing. Account shows the last sync time and a "Sync now" action.                                                                                                                                                                                                                                           |
| Confirmation dialog | Deleting a lesson or word; sign-out                | React Native Reusables alert dialog. The confirming button names the action. Used only for destructive or blocking choices.                                                                                                                                                                                                                                                                                 |
| Toast               | Any                                                | The existing `showErrorToast`, only for failures with no inline place to show them. No success toasts when the result is already visible.                                                                                                                                                                                                                                                                   |
| Account section     | Settings                                           | Top of the Settings tab, above the existing theme and language rows, which stay unchanged. Not signed in: one line on why to sign in and a "Sign in with Google" button. Signed in: the account, last sync, Sync now, Sign out.                                                                                                                                                                             |

## State Patterns

Every screen handles loading, error and offline (INV-5). The device's own database always answers (AD-1), so most "loading" is short and "offline" is rarely an error.

| State                             | Rule                                                                                                                                                                                                       |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading, local data               | Show nothing for the first 300 ms, then skeleton rows shaped like the content. Never a full-screen spinner over local data.                                                                                |
| Loading, network                  | Inline progress where the result will appear (the meaning in the sheet, the sign-in button, an importing card). The rest of the screen stays usable.                                                       |
| First pull after sign-in          | On a device with no local data, lists show skeletons and "Syncing your lessons…", not their empty states, until the first pull lands.                                                                      |
| Empty                             | Each tab has one: a heading, one line, and the one action that fills it (see [Voice and Tone](#voice-and-tone)).                                                                                           |
| Error                             | Inline, at the item that failed, with what still works and a retry. A toast only when there is no such place.                                                                                              |
| Offline                           | Not an error. Local data shows normally. An action that needs the network says so at the point of need (lookup of an uncached word, sign-in, Sync now) and nothing else changes. No global offline banner. |
| Not signed in                     | Everything works (INV-3). The Account section is the only place that asks to sign in.                                                                                                                      |
| Changes waiting / sync failing    | The status line; never a blocking dialog.                                                                                                                                                                  |
| Sign-out with changes waiting     | A dialog explains why it can't sign out yet and waits; no forced option (AD-5).                                                                                                                            |
| Permission: camera, notifications | Asked in context at first use, after a one-line reason, never at app start. If denied: an inline explanation with "Open settings", and the rest of the app keeps working.                                  |
| Deleted on another device         | An open lesson or word removed by a pull shows "This was deleted on another device." and returns to its tab.                                                                                               |
| Reminder with nothing due         | The review session opens to its all-caught-up state, with a way back to the Review tab.                                                                                                                    |
| Focus                             | Native focus and keyboard behavior; no custom focus styling on native.                                                                                                                                     |

## Interaction Primitives

- Tap to act; one filled primary action per screen.
- **Android back** closes the open overlay first, then the full-screen task, then returns to Lessons from any other tab, then leaves the app. Predictive back stays off, as `app.json` already sets.
- **A reminder opened from a cold start** lands in the review session; back goes to the Review tab, not out of the app.
- **No pull-to-refresh**: data is local and sync runs on its own (AD-4); Sync now lives in Account.
- **Motion** is short (≤ 250 ms) and follows the system's reduce-motion setting (`ReduceMotion.System`, as `select.tsx` does).
- **Banned:** sign-in walls; full-screen spinners over local data; raw error text or error codes; English-only strings; stacked overlays; actions reachable only by swipe or long-press.

## Accessibility Floor

Decided (2026-12-04): a practical floor, no formal WCAG commitment.

- Touch targets ≥ 48dp.
- TalkBack: every control has a label, role and state (`aria-label`, `role`, `aria-selected` on tabs, `aria-busy` while loading). A marked word's label includes its status ("reluctant, unknown"). Marking announces its result.
- Every action is reachable with TalkBack, including marking a word in the reader; how the reader groups words for TalkBack is Reader's call.
- Text scales with the system font size up to the largest setting without clipping; text wraps rather than truncates, except one-line metadata in list cards.
- Text contrast ≥ 4.5:1 in light and dark, verified in [DESIGN.md](DESIGN.md#colors). Word status is never shown by color alone.
- Reading order matches visual order on every screen.

## Responsive and Platform

- Phones and tablets, portrait and landscape. Bottom tabs at every width, tablets included (decided 2026-12-04). Reading text caps at 640dp wide and lists at 720dp, centered.
- Safe areas through `ScreenContainer`, as today.
- Android sets the bar: system back, native header, Material-feeling bottom tabs. iOS, as a stretch, uses the same structure with platform headers.

## Inspiration and Anti-patterns

- **Lifted from e-reader dictionaries:** the definition shows over the page and the page stays where it was.
- **Lifted from reading-based language apps:** word status shown in the text itself, so progress is visible while reading. The colors and the three statuses are this app's own.
- **Rejected, sign-in at first launch:** guest first (INV-3); testers reach their first lesson without an account.
- **Rejected, pull-to-refresh:** nothing to refresh; sync is automatic.
- **Left open for the differentiator:** streaks, points and similar motivation features are not in the base system and not banned; E07 decides.

## Key Flows

### KF-1 — Learn the words in content I chose (UJ-1)

Tai, reading a paperback, wants the words on page 42.

1. Tai opens the app for the first time. Lessons shows its empty state; no sign-in prompt. (E01)
2. Taps **Import**, allows the camera after a one-line reason, and photographs the page. Back on Lessons, a card shows "Importing photo…". (E01)
3. The card turns ready; Tai taps it and the Reader opens. (E01, E02)
4. Taps "reluctant". It turns amber, the sheet opens with the word, the meaning fills in, and Tai taps Listen. (E02, E03)
5. Swipes the sheet away and keeps reading, marking two more words. (E02)
6. Opens Words: the three words are there, each with the sentence from page 42. (E04)
7. Next day, a reminder: three words are due. Tai taps it and lands in the review session. (E05)
8. **Climax:** the card shows "reluctant" in the sentence from Tai's own book, with its meaning, and after answering, its next review moves. (E05)

Failure paths: an unreadable photo leaves the card at "Couldn't read this photo. · Try again". Offline in step 4, the sheet says the meaning can't load and the word stays marked. With the camera denied, Import explains and offers Open settings.

### KF-2 — Pick up on another device (UJ-2)

Tai has been using the phone without an account and wants the same words on a tablet.

1. On the phone: Settings → Account → **Sign in with Google**, picks an account. Everything done so far moves into the account without a question. (E06)
2. On the tablet: installs the app, goes to Settings → Account and signs in. (E06)
3. Lessons and Words show skeletons and "Syncing your lessons…", then fill in. (E06)
4. **Climax:** Tai opens the page-42 lesson on the tablet and the three words are already highlighted. (E02, E06)
5. Marks a word on the tablet; seconds later it is in the phone's Words tab. (E02, E04, E06)

Failure paths: offline at sign-in, the button says to connect first. Offline edits show "Saved on this phone. Syncs when you're online." and arrive later. Sign-out with changes waiting is refused with an explanation (AD-5).

### KF-3 — Come back from a review reminder (UJ-3)

Tai is on the bus when a reminder arrives.

1. The notification says words are due, in the app's language. (E05)
2. Tai taps it; the app opens straight into the review session, even from a cold start. (E05)
3. Tai reviews each due word with its meaning, Listen button and sentence, and answers; the card itself is Review's design. (E05, E03)
4. **Climax:** "All caught up. Next review `{time}`." The Review badge clears. (E05)
5. Back goes to the Review tab. (E05)

Failure paths: if the words were already reviewed on another device, the session opens to all caught up. With notifications denied, the Review tab says reminders are off and offers to turn them on. Offline, everything works from the saved meanings (AD-9).
