# Project Handover

## Context Map

[Project context](context/README.md) · [Handover archive](context/history.md)

## Active Project Status

2026-12-31 — PR 25 merged into dev at d325e9d. UROMM-13 verifies library detail-panel keyboard focus lifecycle. Source integration targets dev only; master and public site remain unchanged.

## Live Kanban Board

### To Do

### In Progress

### Done

- [x] [UROMM-13] Keep closed detail controls out of focus and restore keyboard focus without changing pointer scroll.

- [x] [UROMM-12] Restore main catalogue and artwork-grid keyboard parity, visible focus and single activation.

- [x] [UROMM-11] Keep native link actions and restored history usable without a stale page-loading overlay.

- [x] [UROMM-10] Correct the pre-activation scroll sampling race; preserve exact open, wheel and close assertions.

- [x] [UROMM-09] Preserve valid catalogue snapshots and report actual offline failure; leave canonical non-GET requests uncached.

## Handover Protocol

Follow the current request and read the newest log first. Preserve existing edits. Record scope and ownership before work. Verify before completion and archive entries beyond five completed tasks and five handovers.

## Reverse-Chronological Handover Log

### 2026-12-31 — [UROMM-13] Detail keyboard focus lifecycle

**Changed:** Closed detail content inert, keyboard opener focus and restoration, compact named modal with existing floating Close ownership, Escape, desktop Tab-out collapse with focus retained, pointer-close scroll parity.

**Verified:** Real offscreen focus and obscured Tab-out reds; 31 focused Chrome/Pixel5 passes, five platform skips, real BFCache, reduced motion, and pointer activation scroll parity. 67 units, 214 broad browser passes (23 intended skips), two visual and one fail-open guard passed. Independent Kiro reviews accepted.

**Not verified / known gaps:** Native Safari/Firefox, VoiceOver/iOS touch focus and live site. Existing collapsed-strip CSS and tab semantics remain distinct.

**Next agent should:** Keep desktop modeless and compact modal; preserve actual pointer scroll and owner-specific inert restoration.

**Working-tree state:** Source-only dev candidate.


### 2026-12-31 — [UROMM-12] Catalogue card keyboard parity

**Changed:** Share accessible title and filter badge setup across catalogue cards; artwork-only cards have one named action. Extend keyboard and focus rules, preserve pointer focus and prevent held-key chip retrigger.

**Verified:** Actual baseline skipped main controls in Chrome and Pixel5; mouse passed. 30 focused keyboard/pointer cases, 13 worker checks, 67 units, 185 broad Chrome/Pixel5 (16 intended skips), and two visual checks passed. Kiro source and follow-up reviews passed.

**Not verified / known gaps:** Native browser/hardware and live site. Existing detail-panel focus, trap and return remain separate; real diagnostic found closed offscreen Info focus and keyboard opening retaining background focus.

**Next agent should:** Preserve native badge filters and avoid nested card controls; test detail-panel lifecycle separately.

**Working-tree state:** Source-only dev candidate.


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
