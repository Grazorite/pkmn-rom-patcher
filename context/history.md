# Handover archive

Archived Done item: - [x] [UROMM-08] Preserve Retry after failed or invalid catalogue loads and guard global clear during initialization.

### 2026-12-31 — [UROMM-08] Library manifest and Retry recovery

**Changed:** ManifestLoader rejects non-array JSON and keeps retries. Library initialization stops on failure; global filter clear ignores calls until ready.

**Verified:** Original HTTP503 and invalid-array cases failed. A separate floating-double-click red was fixed. Final 67 unit, 104 broad Chromium/Pixel5 cases with 11 intended skips, and eight expanded focused checks passed. Independent Kiro reviews passed.

**Not verified / known gaps:** Real service worker failures, native Safari/Firefox, physical devices and CDN startup starvation. Earlier test infrastructure lacked root config; corrected full run passed.

**Next agent should:** Keep master unchanged; verify on physical mobile before release.

**Working-tree state:** Source-only dev candidate.

Archived Done item: - [x] [UROMM-07] Keep compact patch controls in the viewport and prevent old timers from hiding or duplicating a newer detail panel. Actual synthetic touch and keyboard checks passed.

### 2026-12-31 — [UROMM-07] Compact patch details and rapid switching

**Changed:** A shrinkable single-column grid and 44px compact Close prevent viewport expansion. Label both Close variants, return keyboard focus to search, and guard detail timers by generation and live DOM identity.

**Verified:** At 320/393px the original viewport expanded to 547px. Actual taps failed. Old hide timers also hid a new panel; a replaced node could duplicate its ID. Candidate 25 worker cases passed at 320/393/568/1280px, three keyboard-only mobile skips, 32 focused integration and 67 unit checks. Independent Kiro recheck passed.

**Not verified / known gaps:** Physical touch/Safari/Firefox, native file chooser and public deployment.

**Next agent should:** Verify on actual mobile before public release.

**Working-tree state:** Source-only dev candidate.

Archived Done item: - [x] [UROMM-06] Recover from Apply/checksum worker failures, preserve intact retries and revalidate changed input. Synthetic exact-output regressions and independent review passed.

### 2026-12-31 — [UROMM-06] Processing-worker recovery

**Changed:** `RomPatcher.webapp.js` captures transferred input ownership, clears failed selections and stale checksums, recreates failed workers on retry, and revalidates changed inputs. Worker errors display as text.

**Verified:** 67 unit; 26 affected Chrome cases, six worker cases on desktop and mobile, and 31 discovery/36 Pixel 5 passing case lines. Two runner teardowns stalled. Kiro passed the corrected stale validation.

**Not verified / known gaps:** Native Safari, file chooser, production and narrow-screen Close hit-testing during an artificially held worker reply; the mobile state test uses the existing handler.

**Next agent should:** Run physical mobile acceptance before release; keep master unchanged.

**Working-tree state:** Isolated source-only dev candidate.

Archived Done item: - [x] [UROMM-05] Verify compact details, navigation, rapid Close/filter transitions, upload readiness and Submit persistence. Independent exact runtime review passed.

### 2026-12-30 — [UROMM-05] Verify rapid detail transitions

**Changed:** Cancel the previous floating-control timer when panel state changes. Retain the original transition target precedence. Add deterministic close/reopen and reverse-race coverage.

**Verified:** Prior candidate failed: Close had the visible class but was hidden. Fixed candidate passed both directions; 67 unit, 72 broad Chromium, 3 root, 12 review, 74 discovery and 26 Pixel 5 checks. Independent Kiro source review passed; test-only timer stabilization rerun. Counts overlap.

**Not verified / known gaps:** Pinned Firefox/WebKit, real Safari/mobile touch, native file chooser and public deployment. Earlier focused Firefox/WKWebView evidence applies to the previous candidate.

**Next agent should:** Finish physical mobile Safari acceptance before any public release. Keep master unchanged.

**Working-tree state:** Isolated source-only candidate targeting dev; no live release.

Archived Done item: - [x] [UROMM-04] Verify browser history and repair compact filters, focus, curated art and card activation.

### 2026-12-30 — [UROMM-05] Compact details and browser regressions

- **Changed:** Fixed scrolling and tab access in `adaptive-detail-panel.css`, viewport anchoring in `page-transitions.js` and early autosave in `submit-form.js`. Corrected stale controls and upload timing in browser tests.
- **Verified:** 67 unit, 71 broad and three root checks passed. Pixel 5 emulation passed 25. Firefox and WKWebView passed focused synthetic checks. See [browser notes](context/README.md#browser-regressions).
- **Not verified / known gaps:** Pinned Firefox/WebKit, physical phones, native file choosers and production.
- **Next agent should:** Independently review against dev before integration.
- **Working-tree state:** Local `codex/uromm-05-mobile-regressions` based on 8cac6f3. No push.

Archived Done item: - [x] UROMM-03 — Cover library Back, Forward and refresh on desktop and mobile.

### 2026-12-29 — [UROMM-04] PR 17 review corrections

- **Changed:** `mobile-filter-sheet.js` locks document scrolling and restores focus. `library-app.js` registers curated artwork and handles cards and badges once. Added `discovery-review.spec.js`.
- **Verified:** 67 units, 74 discovery, 12 focused, 32 repeat and six smoke checks passed. Firefox and WKWebView passed four compact sizes and desktop history. Broader synthetic checks passed 47 of 59.
- **Not verified / known gaps:** Twelve inherited mobile failures. Chrome needed two separate reruns after teardown stalled. Pinned Firefox/WebKit, physical devices and production untested.
- **Next agent should:** Independently review the full draft against dev. Keep it unmerged.
- **Working-tree state:** Isolated branch `codex/uromm-discovery-regression` follows reviewed head `a240823cc28c507b2f281e168f1e5ad61825dc71`. Local dev unchanged.

Archived Done item: - [x] UROMM-02 — Fix Firefox restoring stale search and sort controls on library refresh.

### 2026-12-29 — [UROMM-04] Compact filters and browser history

- **Changed:** `mobile-filter-sheet.js` moves live controls between sheet and sidebar. `mobile-filter-sheet.css` keeps navigation and filters on screen. Added two cases in `discovery-redesign-mobile.spec.js`.
- **Verified:** At 320×568 the filter button moved from below the page fold to y=512. Synthetic runs passed 66 units, 6 smoke, 74 Chrome discovery cases and 16 repeats. Firefox and WKWebView checked desktop and four compact sizes, including history, intentional clears and reload.
- **Not verified / known gaps:** Playwright Firefox and WebKit binaries absent. No full Safari, physical device or live checks.
- **Next agent should:** Repeat sheet and history cases on touch hardware when authorized.
- **Working-tree state:** Local dev following 2dfc920. No push.

### 2026-12-22 — UROMM-03 History and WebKit compatibility

- **Changed:** Added history cases, an idle scheduling fallback and persisted-page control recovery that respects manual edits.
- **Verified:** 66 unit and 32 Chrome discovery tests passed, including mobile emulation. On synthetic data Firefox and macOS WKWebView preserved the query, two filters, sort and card order through Back and Forward, then reset all ten cards on reload.
- **Not verified / known gaps:** No physical mobile device, full Safari suite or live site check.
- **Next agent should:** Keep the late-clear and intentional-edit regressions together.
- **Working-tree state:** dev, following 0c9fcd8. Local commit only.

Archived Done item: - [x] UROMM-01 — Verify discovery sorting, filters, curated sections and mobile navigation. Kiro accepted the final revision.

### 2026-12-21 — UROMM-02 Firefox refresh

**Changed:** Kiro synchronized controls in `library-app.js`, disabled native form restoration in `docs/library/index.html`, and removed the Firefox exception in `tests/integration/discovery-redesign.spec.js`.

**Verified:** Codex reproduced stale values before the fix. Installed headless Firefox reset both fields and ten synthetic results after the fix. Same-tab navigation and history Back preserved the query, sort, two filters and two results. All 66 Vitest and 22 Chrome cases passed, including six Pixel 5 emulations. Kiro accepted the evidence.

**Not verified / known gaps:** Full Playwright Firefox, WebKit, physical devices and production.

**Next agent should:** Include the discovery dependencies listed in [project context](context/README.md) when preparing changes.

**Working-tree state:** Local, uncommitted on dev. Prior edits preserved.

### 2026-12-21 — UROMM-01 accepted

**Changed:** Kiro requested and accepted the revised refresh test in `tests/integration/discovery-redesign.spec.js`. All browsers check recent order and curated visibility. Firefox can restore form values independently, so only other browsers assert control resets.

**Verified:** 66 Vitest cases, 16 desktop Chrome and six Pixel 5 emulation cases passed. A separate headless Firefox check reproduced the stale controls with synthetic data.

**Not verified / known gaps:** Full Firefox suite, WebKit, mobile Safari and physical devices untested. Firefox mismatch remains open.

**Next agent should:** Reproduce the Firefox issue before any authorized app fix.

**Working-tree state:** Uncommitted on dev. App files and other edits preserved.

### 2026-12-20 — Discovery coverage

**Changed:** Kiro wrote seven files in tests. Codex corrected navigation, refresh, mobile and manifest assumptions and excluded Vitest units from playwright.config.js.

**Verified:** 66 Vitest cases including 49 new ones. All 22 discovery cases passed in isolated desktop Chrome and Pixel 5 emulation. Synthetic data only.

**Not verified / known gaps:** Kiro desktop timed out before final review. No Firefox, WebKit, physical device or live data.

**Next agent should:** Have Kiro review the corrections. Include the untracked dependencies in [project context](context/README.md) when preparing changes.

**Working-tree state:** Local, uncommitted on dev. Pre-existing work preserved.
