# Handover archive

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
