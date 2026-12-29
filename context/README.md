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

At 768 CSS pixels and below, [MobileFilterSheet](../docs/assets/js/mobile/mobile-filter-sheet.js) moves the sidebar controls into the sheet. Closing it or widening the viewport returns the same nodes to the sidebar. Keep one search input and one set of checkbox IDs so listeners, labels and restored values stay connected. The [sheet stylesheet](../docs/assets/css/components/mobile-filter-sheet.css) keeps layout containment off the mobile body so fixed controls stay in the viewport.

For [mobile discovery checks](../tests/mobile/discovery-redesign-mobile.spec.js), scroll to Sort first and check the filter button and navigation are still on screen. Open the sheet, search for Quest and tap the GBA label. Expect four cards before filtering and three afterward. Check reopen, desktop resize, Back and reload. Include 320×568 and 568×320 to catch clipping in both orientations.
