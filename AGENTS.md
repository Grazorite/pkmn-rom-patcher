# Project Handover

## Context Map

[Project context](context/README.md) · [Handover archive](context/history.md)

## Active Project Status

2026-12-31 — PR 21 merged into dev at 8e2cc94. UROMM-09 verifies canonical manifest recovery under a controlling service worker. Source integration targets dev only; master and the public site remain unchanged.

## Live Kanban Board

### To Do

### In Progress

### Done

- [x] [UROMM-09] Preserve valid catalogue snapshots and report actual offline failure; leave canonical non-GET requests uncached.

- [x] [UROMM-08] Preserve Retry after failed or invalid catalogue loads and guard global clear during initialization.

- [x] [UROMM-07] Keep compact patch controls in the viewport and prevent old timers from hiding or duplicating a newer detail panel. Actual synthetic touch and keyboard checks passed.

- [x] [UROMM-06] Recover from Apply/checksum worker failures, preserve intact retries and revalidate changed input. Synthetic exact-output regressions and independent review passed.

- [x] [UROMM-05] Verify compact details, navigation, rapid Close/filter transitions, upload readiness and Submit persistence. Independent exact runtime review passed.

## Handover Protocol

Follow the current request and read the newest log first. Preserve existing edits. Record scope and ownership before work. Verify before completion and archive entries beyond five completed tasks and five handovers.

## Reverse-Chronological Handover Log

### 2026-12-31 — [UROMM-09] Manifest service-worker recovery

**Changed:** Canonical GET caches only valid JSON arrays and serves validated snapshots after network rejection, or 503 if none. HTTP errors remain visible; canonical non-GET bypasses caching.

**Verified:** Seven of eight baseline cases failed; final 20 controlled browser checks and 67 unit tests passed. Final broad Chromium/Pixel5: 123 passed, 11 skips, one inherited compact scroll failure. Prior dev independently failed two of five scroll repeats; final six focused scroll repeats passed. Kiro reviews passed.

**Not verified / known gaps:** First uncontrolled visit lacks a snapshot; native browsers, physical devices, live site and unrelated scroll drift remain separate.

**Next agent should:** Investigate compact scroll separately.

**Working-tree state:** Source-only dev candidate.

### 2026-12-31 — [UROMM-08] Library manifest and Retry recovery

**Changed:** ManifestLoader rejects non-array JSON and keeps retries. Library initialization stops on failure; global filter clear ignores calls until ready.

**Verified:** Original HTTP503 and invalid-array cases failed. A separate floating-double-click red was fixed. Final 67 unit, 104 broad Chromium/Pixel5 cases with 11 intended skips, and eight expanded focused checks passed. Independent Kiro reviews passed.

**Not verified / known gaps:** Real service worker failures, native Safari/Firefox, physical devices and CDN startup starvation. Earlier test infrastructure lacked root config; corrected full run passed.

**Next agent should:** Keep master unchanged; verify on physical mobile before release.

**Working-tree state:** Source-only dev candidate.

### 2026-12-31 — [UROMM-07] Compact patch details and rapid switching

**Changed:** A shrinkable single-column grid and 44px compact Close prevent viewport expansion. Label both Close variants, return keyboard focus to search, and guard detail timers by generation and live DOM identity.

**Verified:** At 320/393px the original viewport expanded to 547px. Actual taps failed. Old hide timers also hid a new panel; a replaced node could duplicate its ID. Candidate 25 worker cases passed at 320/393/568/1280px, three keyboard-only mobile skips, 32 focused integration and 67 unit checks. Independent Kiro recheck passed.

**Not verified / known gaps:** Physical touch/Safari/Firefox, native file chooser and public deployment.

**Next agent should:** Verify on actual mobile before public release.

**Working-tree state:** Source-only dev candidate.

### 2026-12-31 — [UROMM-06] Processing-worker recovery

**Changed:** `RomPatcher.webapp.js` captures transferred input ownership, clears failed selections and stale checksums, recreates failed workers on retry, and revalidates changed inputs. Worker errors display as text.

**Verified:** 67 unit; 26 affected Chrome cases, six worker cases on desktop and mobile, and 31 discovery/36 Pixel 5 passing case lines. Two runner teardowns stalled. Kiro passed the corrected stale validation.

**Not verified / known gaps:** Native Safari, file chooser, production and narrow-screen Close hit-testing during an artificially held worker reply; the mobile state test uses the existing handler.

**Next agent should:** Run physical mobile acceptance before release; keep master unchanged.

**Working-tree state:** Isolated source-only dev candidate.

### 2026-12-30 — [UROMM-05] Verify rapid detail transitions

**Changed:** Cancel the previous floating-control timer when panel state changes. Retain the original transition target precedence. Add deterministic close/reopen and reverse-race coverage.

**Verified:** Prior candidate failed: Close had the visible class but was hidden. Fixed candidate passed both directions; 67 unit, 72 broad Chromium, 3 root, 12 review, 74 discovery and 26 Pixel 5 checks. Independent Kiro source review passed; test-only timer stabilization rerun. Counts overlap.

**Not verified / known gaps:** Pinned Firefox/WebKit, real Safari/mobile touch, native file chooser and public deployment. Earlier focused Firefox/WKWebView evidence applies to the previous candidate.

**Next agent should:** Finish physical mobile Safari acceptance before any public release. Keep master unchanged.

**Working-tree state:** Isolated source-only candidate targeting dev; no live release.
