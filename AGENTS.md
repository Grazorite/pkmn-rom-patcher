# Project Handover

## Context Map

[Project context](context/README.md) · [Handover archive](context/history.md)

## Active Project Status

2026-12-31 — PR 23 merged into dev at a7de27a. UROMM-11 verifies native link action and history loading feedback. Source integration targets dev only; master and the public site remain unchanged.

## Live Kanban Board

### To Do

### In Progress

### Done

- [x] [UROMM-11] Keep native link actions and restored history usable without a stale page-loading overlay.

- [x] [UROMM-10] Correct the pre-activation scroll sampling race; preserve exact open, wheel and close assertions.

- [x] [UROMM-09] Preserve valid catalogue snapshots and report actual offline failure; leave canonical non-GET requests uncached.

- [x] [UROMM-08] Preserve Retry after failed or invalid catalogue loads and guard global clear during initialization.

- [x] [UROMM-07] Keep compact patch controls in the viewport and prevent old timers from hiding or duplicating a newer detail panel. Actual synthetic touch and keyboard checks passed.

## Handover Protocol

Follow the current request and read the newest log first. Preserve existing edits. Record scope and ownership before work. Verify before completion and archive entries beyond five completed tasks and five handovers.

## Reverse-Chronological Handover Log

### 2026-12-31 — [UROMM-11] Native link and history feedback

**Changed:** Show loading for ordinary same-tab document links only, recheck late cancellation, resolve exact origin and clear pending/stale feedback on pagehide and persisted pageshow.

**Verified:** Six original failure cases, real BFCache red and subsequent fixes. 67 unit, 155 broad Chrome/Pixel5 (16 intended skips), eight additional patcher and 29 strengthened BFCache-enabled focused checks (three desktop-only skips) passed. Real restored documents had an actual departure overlay. Independent Kiro accepted the click logic.

**Not verified / known gaps:** Safari/Firefox, physical devices, live site. Aborted document loads or attachment responses without download attributes are separate pre-existing cases.

**Next agent should:** Keep native link ownership and history restoration; do not remove pending-load feedback.

**Working-tree state:** Source-only dev candidate.


### 2026-12-31 — [UROMM-10] Compact scroll acceptance

**Changed:** Test-only. Capture trusted card activation before delegated opening, check position immediately after open, and retain exact wheel/close/unlock checks. Add direct mouse/touch with intervening scroll.

**Verified:** Actual old test sampled 1104, auto-scrolled 1425→780 before activation, then failed expecting 1104. No locked scroll event. Final 20 focused repeats, four reduced-motion, 67 units and 128 broad browser cases passed; 11 intended skips. Kiro causal and independent reviews accepted.

**Not verified / known gaps:** Native Safari/Firefox, physical touch, live site. No demonstrated post-activation product drift.

**Next agent should:** Keep exact activation boundary; do not relax equality.

**Working-tree state:** Test-only dev candidate; product code unchanged.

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
