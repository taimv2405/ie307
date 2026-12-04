---
type: epic
title: Word lookup
parent: initiative-language-app
covers: [R3]
sources:
  - _bmad-output/initiative-language-app/initiative-language-app.md
  - _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md
companions: []
after: []
refined: false
risk: high
---

# Word lookup

## Description

Any English word gets its Vietnamese meaning and English pronunciation through one device-side `lookup(word)`, for the reader, vocabulary and review (parent R3). It is the least certain epic: it settles the dictionary source first (OQ-6), since three epics depend on it, and whether a dictionary can be bundled (OQ-4).

## Outcome

A learner sees what an unknown word means in Vietnamese and hears it, fast enough not to break their reading.

## Done when

- A sample of common English words each return a correct Vietnamese meaning and play their pronunciation on an Android phone.
- Lookup p95 is ≤ 1.5 s on a mid-range Android phone with every meaning correct, read from `lib/logger` timings (OKR-2 Passable).
- Results cache in a local table that never syncs, and a lookup with no network and no cached answer shows an offline state, not an error (AD-10, C5).
- The epic's tests ship with it (C6).

## Boundaries

- Needs: the local database for the lookup cache from epic-account-sync.
- Hands over: `lookup(word)` and its contract, a word in and a meaning and pronunciation out, agreed at Reader's kickoff, to epic-reader, epic-review and epic-vocabulary, which build against sample data until it delivers.
- Shares: `baseForm(token)` and its table, owned by epic-reader, is the key lookup answers by (AD-14).
- If a network source needs a server-side key: an API module, and the guest API route question in the parent's Notes goes to Winston.
- Out: saving the meaning onto the marked word (epic-reader, AD-9); offline lookup of any word until a bundled dictionary is found (OQ-4, OKR-5 Excellent).

## References

- parent — _bmad-output/initiative-language-app/initiative-language-app.md, sections Requirements (R3), Notes
- prd — _bmad-output/initiative-language-app/prd-language-app/prd-language-app.md, sections Epic map (E03), OKRs (OKR-2, OKR-5), Deferred decisions and risks (OQ-4, OQ-6)
- architecture — _bmad-output/initiative-language-app/arch-spine-language-app/arch-spine-language-app.md, sections Invariants and decisions (AD-9, AD-10, AD-14), Contract index, Capability map, Explicitly deferred decisions
