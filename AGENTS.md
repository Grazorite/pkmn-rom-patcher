# Project Handover

## Context Map

[Project context](context/README.md) · [Handover archive](context/history.md)

## Active Project Status

2026-12-30 — PR 17 merged into dev at 8cac6f3. UROMM-05 is verified locally against that base and awaits independent review. No deployment.

## Live Kanban Board

### To Do

### In Progress

### Done

- [x] [UROMM-05] Codex verified compact details, navigation, floating controls, upload readiness and Submit persistence.

- [x] [UROMM-04] Verify browser history and repair compact filters, focus, curated art and card activation.

- [x] UROMM-03 — Cover library Back, Forward and refresh on desktop and mobile.

- [x] UROMM-02 — Fix Firefox restoring stale search and sort controls on library refresh.

- [x] UROMM-01 — Verify discovery sorting, filters, curated sections and mobile navigation. Kiro accepted the final revision.

## Handover Protocol

Follow the current request and read the newest log first. Preserve existing edits. Record scope and ownership before work. Verify before completion and archive entries beyond five completed tasks and five handovers.

## Reverse-Chronological Handover Log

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

### 2026-12-21 — UROMM-02 Firefox refresh

**Changed:** Kiro synchronized controls in `library-app.js`, disabled native form restoration in `docs/library/index.html`, and removed the Firefox exception in `tests/integration/discovery-redesign.spec.js`.

**Verified:** Codex reproduced stale values before the fix. Installed headless Firefox reset both fields and ten synthetic results after the fix. Same-tab navigation and history Back preserved the query, sort, two filters and two results. All 66 Vitest and 22 Chrome cases passed, including six Pixel 5 emulations. Kiro accepted the evidence.

**Not verified / known gaps:** Full Playwright Firefox, WebKit, physical devices and production.

**Next agent should:** Include the discovery dependencies listed in [project context](context/README.md) when preparing changes.

**Working-tree state:** Local, uncommitted on dev. Prior edits preserved.
