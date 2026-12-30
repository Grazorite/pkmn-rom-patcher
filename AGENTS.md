# Project Handover

## Context Map

[Project context](context/README.md) · [Handover archive](context/history.md)

## Active Project Status

2026-12-31 — PR 19 merged into dev at 2af852b. UROMM-07 candidate fixes compact patch details and rapid reselection. Source integration targets dev only; master and the public site remain unchanged.

## Live Kanban Board

### To Do

### In Progress

### Done

- [x] [UROMM-07] Keep compact patch controls in the viewport and prevent old timers from hiding or duplicating a newer detail panel. Actual synthetic touch and keyboard checks passed.

- [x] [UROMM-06] Recover from Apply/checksum worker failures, preserve intact retries and revalidate changed input. Synthetic exact-output regressions and independent review passed.

- [x] [UROMM-05] Verify compact details, navigation, rapid Close/filter transitions, upload readiness and Submit persistence. Independent exact runtime review passed.

- [x] [UROMM-04] Verify browser history and repair compact filters, focus, curated art and card activation.

- [x] UROMM-03 — Cover library Back, Forward and refresh on desktop and mobile.


## Handover Protocol

Follow the current request and read the newest log first. Preserve existing edits. Record scope and ownership before work. Verify before completion and archive entries beyond five completed tasks and five handovers.

## Reverse-Chronological Handover Log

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

### 2026-12-30 — [UROMM-05] Compact details and browser regressions

- **Changed:** Fixed scrolling and tab access in `adaptive-detail-panel.css`, viewport anchoring in `page-transitions.js` and early autosave in `submit-form.js`. Corrected stale controls and upload timing in browser tests.
- **Verified:** 67 unit, 71 broad and three root checks passed. Pixel 5 emulation passed 25. Firefox and WKWebView passed focused synthetic checks. See [browser notes](context/README.md#browser-regressions).
- **Not verified / known gaps:** Pinned Firefox/WebKit, physical phones, native file choosers and production.
- **Next agent should:** Independently review against dev before integration.
- **Working-tree state:** Local `codex/uromm-05-mobile-regressions` based on 8cac6f3. No push.

### 2026-12-29 — [UROMM-04] PR 17 review corrections

- **Changed:** `mobile-filter-sheet.js` locks document scrolling and restores focus. `library-app.js` registers curated artwork and handles cards and badges once. Added `discovery-review.spec.js`.
- **Verified:** 67 units, 74 discovery, 12 focused, 32 repeat and six smoke checks passed. Firefox and WKWebView passed four compact sizes and desktop history. Broader synthetic checks passed 47 of 59.
- **Not verified / known gaps:** Twelve inherited mobile failures. Chrome needed two separate reruns after teardown stalled. Pinned Firefox/WebKit, physical devices and production untested.
- **Next agent should:** Independently review the full draft against dev. Keep it unmerged.
- **Working-tree state:** Isolated branch `codex/uromm-discovery-regression` follows reviewed head `a240823cc28c507b2f281e168f1e5ad61825dc71`. Local dev unchanged.
