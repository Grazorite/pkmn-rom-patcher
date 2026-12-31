# Project context

The public site is in `docs/`. Keep test fixtures synthetic and separate from the published site. Run Vitest separately from Playwright.

## Discovery checks

Run `node_modules/.bin/vitest run` for the module tests. Playwright ignores the Vitest unit directory. Run the [desktop spec](../tests/integration/discovery-redesign.spec.js) with the Chromium project and the [mobile spec](../tests/mobile/discovery-redesign-mobile.spec.js) with mobile-chrome. Use an isolated local server for the library, JS and CSS. [The fixture helper](../tests/fixtures/discovery-redesign-page.js) provides synthetic manifest data, stubs icons and blocks external requests. No ROM or patch is needed.

Requirement 5.5 in [discovery UX](../.kiro/specs/discovery-ux/requirements.md) covers navigation within the same tab. [StateManager](../docs/assets/js/utils/state-manager.js) intentionally clears state on reload. [Mobile navigation](../docs/assets/css/components/viewport-navigation.css) uses the collapsed icon links.

The library depends on `sort-manager.js`, `filter-bar.js` and `curated-sections.js` in `docs/assets/js/modules/` and `sort-control.css`, `filter-bar.css` and `curated-sections.css` in `docs/assets/css/components/`. Keep these with the corresponding library, HTML and stylesheet changes. Preserve the Vitest config, package manifests and `utils.test.js` when collecting the related changes.

### Firefox refresh regression

In the [discovery test](../tests/integration/discovery-redesign.spec.js), a refresh must clear the query, select Recent, show curated rows and restore recent order on every browser. The library disables browser autocomplete for the two controls and explicitly synchronizes both when restoring state. Keep these checks separate from same-tab navigation and history Back, which should retain active search, sort and filters. With the synthetic catalogue, Quest plus GBA and Completed in Z–A order yields two results before navigating and on return. A refresh restores all ten.

### History and browser compatibility

Back and Forward should preserve the query, sort, both active filters and the ordered card IDs, including changes made after returning. Use the same-origin away page in the fixture for real history traversal. A persisted `pageshow` can precede WebKit clearing autocomplete-off fields. Restore controls from the rendered state without rerunning the search. Stop delayed restoration on input so an intentional clear stays cleared. Ordinary loads and refreshes bypass that recovery.

Use `Utils.runWhenIdle` for deferred library work, icon setup and image preloading. WebKit can lack `requestIdleCallback`. The integration spec simulates both the missing API and late form clearing.

### Compact library filters

At 768 CSS pixels and below, [MobileFilterSheet](../docs/assets/js/mobile/mobile-filter-sheet.js) moves the sidebar controls into the sheet. Closing it or widening the viewport returns the same nodes to the sidebar. Keep one search input and one set of checkbox IDs so listeners, labels and restored values stay connected. The [sheet stylesheet](../docs/assets/css/components/mobile-filter-sheet.css) keeps layout containment off the library body at every width so fixed controls stay in the viewport.

For [mobile discovery checks](../tests/mobile/discovery-redesign-mobile.spec.js), scroll to Sort first and check the filter button and navigation are still on screen. Open the sheet, search for Quest and tap the GBA label. Expect four cards before filtering and three afterward. Check reopen, desktop resize, Back and reload. Include 320×568 and 568×320 to catch clipping in both orientations.

### Filter and card interaction checks

Run [discovery review](../tests/integration/discovery-review.spec.js) and [mobile filters](../tests/mobile/mobile-filters.spec.js) with the Chromium project on the synthetic loopback fixture. The swipe case uses the Chromium DevTools Protocol. Test wheel and swipe movement over the exposed backdrop and inside the sheet. Closing or resizing restores the document position. The 300 ms opening transition is disabled for reduced motion.

Keep the background inert while the dialog is open. Tab wraps between Close and the last available control. Escape returns focus to the floating button. Use [UIManager](../docs/assets/js/modules/ui.js) to keep expansion and keyboard access together. When a checkbox is rebuilt, restore focus to its replacement or its group button. Use the [sidebar focus outline](../docs/assets/css/components/sidebar.css) with the existing [text token](../docs/assets/css/base/variables.css).

[Library card events](../docs/assets/js/modules/library-app.js) handle both the grid and curated rows. Leave View All to the section renderer. After replacing rows, register the new artwork with the [image loader](../docs/assets/js/utils/image-loader.js). Check both ends of each row with invented SVG and a missing image. Verify that badges only filter and that repeated rendering still opens details exactly once.

### Browser regressions

In [compact details](../tests/mobile/mobile-detail-panel.spec.js), record the exact document scroll position at the trusted card activation, in the capture phase before the app’s delegated bubble handler. A Playwright locator click can auto-scroll again after a trial click, so do not use the earlier scroll sample as the lock boundary. Wait for the opening animation to reach the viewport edges and verify that exact position immediately, at the panel end, after a further gesture and through close. The separate raw mouse/touch test changes document scroll before selecting the card and checks the actual activation, not the stale earlier position. At 320×568 the floating Close button must leave Links reachable even without icons. At 568×320 the header must scroll away so the tabs work. Widening the window beyond 768px restores document scrolling. Close and reopening within the 150 ms cross-fade cancels the prior timer; after both transitions, the visible floating control must match the current panel and the document lock. The reverse quick close must not retain the visible class.

The [navigation bar](../docs/assets/css/components/viewport-navigation.css) is 60px tall with a 24px content gap. The floating filter button opens the compact sheet or toggles the desktop sidebar. On Home, the transition belongs to the content so Back to Top stays anchored to the viewport.

Run the [patcher integration checks](../tests/integration/patcher.spec.js) with the local worker scripts available. The tests supply an invented IPS record and 4096 zero bytes with CRC32 `c71c0011`. Wait until the file input is enabled. Playwright can otherwise set a disabled input before initialization clears it.

The [Submit persistence test](../tests/core/state-persistence.spec.js) holds animation frames until navigation. Once the base options and fields exist, restore values and bind autosave before deferring visual updates.

### Patcher worker recovery

The Apply and checksum workers transfer their input buffers instead of copying them. Keep one processing request in flight and capture the input references. A reply restores bytes to the request's own files; it must never save an obsolete result or validate a replacement using detached input. After a stale reply, revalidate the current patch against the returned ROM or calculate the current ROM's own checksum.

If a worker fails unexpectedly, discard only unusable selections (a failed checksum requires selecting the ROM again), clear stale checksum information, stop the spinner and keep Apply disabled until valid inputs are selected again. Recreate the failed worker on the next processing request, not in a crash loop. A synchronous Apply send failure preserves intact inputs and the prior validation state. Worker error text is displayed as plain text. Do not auto-refetch patches or duplicate large buffers to conceal failures.

Run [worker recovery](../tests/integration/patcher-worker-recovery.spec.js) using invented IPS, zero-filled ROM and ZIP bytes. Check recovery and byte-identical retry, checksum recovery, synchronous send failure, stale source validation, replaced ROM checksum and optional ZIP output. The host hides the upstream optional-patch selector; that test drives the core path directly and is not a visible optional-patch UI acceptance. Compact emulation exercises the stale-selection transition using actual tap. At 320 and 393 CSS pixels the single-column grid must not expand beyond the device viewport when checksum text appears. The named Close is at least 44 × 44 CSS pixels on compact screens, and keyboard Enter returns focus to search.

The Close/open timers must check both the latest selection generation and the actual connected panel identity. A search rerender can replace the old node before the close animation finishes. Never reattach a removed node, unblock an obsolete panel, or hide a newer selection. The worker recovery test verifies a single visible, opaque, non-inert selected panel after both old/current timer boundaries, and actual touch/click and exact synthetic download results.

Native Safari, Firefox, physical touch/file chooser and production remain separate checks.

### Library manifest recovery

A successfully loaded empty JSON array is a valid catalogue with no results. An HTTP failure, malformed JSON, or a non-array response is a load failure; keep trying the normal manifest paths and retry schedule rather than caching an apparent empty catalogue. ROMLibraryApp.loadHacks() reports success to initialization; on terminal failure, the existing error and Retry retain ownership of the grid. Do not schedule the usual curated/filter/grid rendering or bind the normal data controls against a failed load. The global floating filter double-click may bypass those listeners, so clear filters only when initialization is complete. The Retry button performs a normal reload.

Run [library recovery](../tests/integration/library-recovery.spec.js) in desktop and compact Chrome with only synthetic catalogue entries. Hold the error through the deferred-render window, recover on Retry, reject a non-array 200 response, check the genuine empty-array control, and verify global clear during initialization and after a successful load.


### Service-worker manifest recovery

The service worker treats only canonical GET requests under its own registration scope as the catalogue. Non-GET requests for the canonical URL bypass caching. The worker caches a valid HTTP 200 JSON array, including an empty array, in the dedicated manifest cache. On network rejection it uses a valid snapshot from that cache; otherwise it returns HTTP 503. Do not synthesize an empty success. Keep actual malformed and HTTP error responses available to ManifestLoader's retry logic. Storage failures must not hide a successful network response or turn a missing catalogue into valid data. Offline recovery is available after a controlled successful load, not necessarily the first uncontrolled visit. Awaiting the manifest cache write keeps the next offline fetch deterministic.

Run [manifest service-worker recovery](../tests/integration/manifest-service-worker.spec.js) with actual service workers enabled. Its isolated loopback server serves only invented catalogue responses, the exact worker and loader, and harmless empty precache responses. Verify cold and warm failures, latest successful snapshot, network errors and malformed responses, cache denial and real Cache API put rejection, unrelated caches and lookalike paths, non-GET network semantics, and actual loader retry. Use the desktop Chromium and mobile-chrome projects. Native browser/hardware and live hosting remain separate checks.


### Native navigation feedback

[Page transitions](../docs/assets/js/utils/page-transitions.js) show the overlay only for an ordinary primary same-origin HTTP(S) document navigation in this tab. Native modified click, new-tab targets, downloads, fragments and cancelled events keep the original page usable. Resolve the URL against the document base and compare exact origins; never intercept native navigation or focus. Recheck cancellation and link eligibility after event dispatch. On pagehide cancel pending feedback; on a persisted pageshow remove the stale departure overlay immediately.

Run [navigation transitions](../tests/integration/navigation-transition.spec.js) with synthetic loopback destinations in desktop Chromium and mobile-chrome. Verify trusted modified/middle clicks, keyboard popup, late cancellation, fragment scrolling, attachment download, same-tab mouse/tap/Enter and `_top`, and origin-prefetch lookalikes. Real BFCache acceptance requires persisted pageshow and an observed departure overlay; enable BFCache in Chromium for that focused run. The simulated pageshow case checks wiring only. An aborted document load, HTTP 204 or a server attachment without a download attribute can still leave feedback; these are separate known baseline cases. Native Safari/Firefox and live site remain separate.


### Catalogue card keyboard parity

[UIManager](../docs/assets/js/modules/ui.js) prepares the same accessible title and three actionable filter badges for curated and main full cards. A full card must not become an enclosing button: its badge buttons are independent. Artwork-only grid cards expose one named action on the card. The version badge is presentation only. Apply semantics within the batched render using the rendered mode. [Library delegated key handling](../docs/assets/js/modules/library-app.js) handles Enter and Space once, preserves badge-only filtering, and moves keyboard focus to the active chip. Pointer/touch activation must not force keyboard focus to the chip. Suppress repeated Enter/Space on a newly focused filter chip so holding the badge key cannot undo the filter; a separate deliberate key press still toggles it. Reuse the existing visible focus token, with an inset outline for artwork cards.

Run [library card keyboard](../tests/integration/library-card-keyboard.spec.js) in desktop Chromium and mobile-chrome using the invented catalogue. Follow real Tab order through the filter bar, verify named controls, no nested buttons, visible focus, exact single opens, badge-only filtering, pointer/touch, sort/view rerender, and held-key focus transfer. Detail-panel focus management (including closed panel controls, opening focus and close return) is an existing separate concern. Native browsers and live devices remain separate.


### Detail panel keyboard focus lifecycle

[The floating-controls manager](../docs/assets/js/floating-buttons.js) synchronizes focus with the final detail class state once per mutation batch. Closed or collapsed detail content is inert; leave the outer panel's existing pointer hit-testing intact. Initialize at runtime so script/version mismatch does not permanently disable pointer controls. Keyboard opening focuses the named detail heading. Keyboard Escape or floating Close restores the originating control, its visible same-section replacement, or the visible sort fallback. Pointer close and outside collapse retain intended focus and document scroll; do not force the opener. Desktop remains modeless. A native Tab leaving the panel collapses it via the existing path without overriding the newly focused background control.

At compact widths the panel is modal: only the background elements this manager made inert are restored on close or resize. The existing external floating Close is accessible via the dialog's ARIA ownership and remains in the compact Tab cycle. Real Chromium AX verified containment; native VoiceOver and iOS remain separate. Reconcile on persisted pageshow, and retain the existing scroll lock and crossfade timers.

Run [detail keyboard](../tests/integration/library-detail-keyboard.spec.js) on desktop and compact Chrome with invented catalogue. Verify closed Tab/programmatic focus, named opening, Escape/Close/reopen, compact Tab boundary, true desktop covered Tab-out, duplicate curated and removed opener fallback, responsive resize, reduced motion, ordinary pointer/touch and measured activation scroll. Enable BFCache for separate actual restore acceptance; default disabled browser jobs skip only the persisted case. Do not claim native screen-reader or live-site acceptance. The existing collapsed-strip layout, tab semantics and physical VoiceOver behavior remain separate.
