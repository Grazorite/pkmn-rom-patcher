# Implementation Plan: Discovery UX

## Overview

Enhance the ROM Library page with Hackdex-inspired curated browsing: enhanced card layout with cover art and system accents, tag-based filter bar, curated sections, sort controls, improved sidebar filter UX, and responsive adaptations. All vanilla JS ES6 modules, no frameworks. New modules: `SortManager`, `CuratedSectionRenderer`, `FilterBarRenderer`. New CSS: `curated-sections.css`, `filter-bar.css`, `sort-control.css`. Modifications to `UIManager`, `SearchManager`, `ROMLibraryApp`, `hack-grid.css`.

## Tasks

- [x] 1. Create SortManager module and sort control CSS
  - [x] 1.1 Create `docs/assets/js/modules/sort-manager.js` with `SortManager` class
    - Implement `constructor()` with `currentSort = 'recent'`
    - Implement `sort(hacks, sortKey)` returning sorted array for all 5 sort options: `recent` (meta.released descending), `top-rated` (meta.rating descending), `title-az` (title localeCompare ascending), `title-za` (title localeCompare descending), `system` (meta.system alphabetical)
    - Implement `getSortOptions()` returning array of `{key, label}` objects
    - Implement `setSort(sortKey)` and `getCurrentSort()` accessors
    - Guard against missing/null `meta.released`, `meta.rating` fields (sort to end)
    - _Requirements: 5.1, 5.2, 5.3_


  - [ ]* 1.2 Write property test for sort correctness (Property 8)
    - **Property 8: Sort Correctness**
    - Generate random hack arrays with varying `meta.released`, `meta.rating`, `title`, `meta.system` values
    - Verify each sort key produces correct ordering and output contains exactly the same elements as input
    - Use fast-check `fc.array(arbitraryHack())` generator
    - **Validates: Requirements 4.1, 4.2, 5.3**

  - [x] 1.3 Create `docs/assets/css/components/sort-control.css`
    - Style `.sort-control` container for results header placement
    - Style `.sort-select` as a `<select>` dropdown matching existing UI theme (use CSS variables from `variables.css`)
    - Mobile (≤768px): compact dropdown rendering
    - _Requirements: 5.1, 8.5_

- [x] 2. Create summary text extraction utility and enhanced card layout
  - [x] 2.1 Add `extractSummary(changelog)` function to `docs/assets/js/modules/utils.js` (or as a helper in `ui.js`)
    - Find "## Overview" heading in changelog markdown string
    - Extract first paragraph after heading until next `##` or end
    - Strip HTML tags and markdown syntax (`#`, `*`, `_`, backticks)
    - Truncate to 120 characters with ellipsis ("…") if exceeded
    - Return empty string if changelog is absent, not a string, or has no "## Overview" section
    - Never throw — guard with try-catch returning empty string
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [ ]* 2.2 Write property test for summary text extraction (Property 15)
    - **Property 15: Summary Text Extraction and Formatting**
    - Generate random changelog strings with/without "## Overview" sections using `arbitraryChangelog()` generator
    - Verify output is plain text (no HTML tags, no markdown syntax chars)
    - Verify output ≤ 120 characters, with ellipsis appended when truncated
    - Verify empty string returned when no "## Overview" section or no changelog
    - **Validates: Requirements 7.1, 7.2, 7.3, 7.4**

  - [x] 2.3 Modify `UIManager.createHackCard()` in `docs/assets/js/modules/ui.js`
    - Accept optional `systemColors` parameter
    - Set `--card-system-color` inline CSS property from `systemColors[hack.meta.system].colors.primary` when available
    - Add `boxArt` → `banner` → styled placeholder fallback chain for card image
    - Add summary text below title/author using `extractSummary(hack.changelog)`
    - Add version badge via `renderBadge('version', hack.meta.version)` alongside existing badges
    - Hide summary text in grid view mode (`.grid-view .hack-card-summary { display: none }`)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.3, 2.4, 7.5_


  - [ ]* 2.4 Write property test for card image fallback chain (Property 1)
    - **Property 1: Card Image Fallback Chain**
    - Generate hack objects with varying `meta.images.boxArt` and `meta.images.banner` presence
    - Verify rendered card uses boxArt when present, banner when boxArt absent, placeholder when both absent
    - **Validates: Requirements 1.1, 1.2**

  - [ ]* 2.5 Write property test for card metadata completeness (Property 2)
    - **Property 2: Card Metadata Completeness**
    - Generate hack objects with non-null `meta`
    - Verify rendered card HTML contains title, author (or "Unknown"), version badge if version present, and summary text area
    - **Validates: Requirements 1.3, 1.5**

  - [ ]* 2.6 Write property test for system color application (Property 3)
    - **Property 3: System Color Application**
    - Generate hack objects with known and unknown `meta.system` values against a systemColors map
    - Verify `--card-system-color` is set to correct primary color for known systems, and not set for unknown systems
    - **Validates: Requirements 2.1, 2.3, 2.4**

- [x] 3. Modify hack-grid.css for system accents and card enhancements
  - Update `docs/assets/css/components/hack-grid.css`:
    - Add `border-left: 3px solid var(--card-system-color, var(--accent))` to `.hack-card`
    - Add hover `box-shadow` using `var(--card-system-color)` with low opacity
    - Add `.hack-card-summary` class with 2-line truncation (`-webkit-line-clamp: 2`)
    - Hide `.hack-card-summary` in `.grid-view` mode
    - Mobile (≤480px): reduced image height, smaller fonts
    - Respect `prefers-reduced-motion` for hover animations
  - _Requirements: 1.4, 1.6, 2.1, 2.2, 7.5, 8.3, 8.4_

- [x] 4. Checkpoint - Verify card enhancements and sort
  - Ensure all property tests pass (`npx vitest --run`)
  - Ensure smoke tests pass (`npm run test:smoke`)
  - Ask the user if questions arise.

- [x] 5. Create FilterBarRenderer module and filter bar CSS
  - [x] 5.1 Create `docs/assets/js/modules/filter-bar.js` with `FilterBarRenderer` class
    - Implement `constructor(containerEl)` storing reference to container element
    - Implement `render(filterOptions, activeFilters)` rendering tag chips for most common tags, systems, and statuses (cap at top 20)
    - Each chip is `<button class="tag-chip" data-filter-type="..." data-filter-value="...">`
    - Implement `update(activeFilters)` updating chip selected states, active count display, and "Clear all" button visibility
    - Implement `onChipClick(callback)` and `onClearAll(callback)` for event delegation
    - Render active filters as removable chips with close icon
    - _Requirements: 3.1, 3.2, 3.3, 3.6, 6.3_


  - [ ]* 5.2 Write property test for filter bar chip generation (Property 4)
    - **Property 4: Filter Bar Chip Generation**
    - Generate manifest datasets with varying tags, systems, statuses
    - Verify rendered chips are a subset of values in the dataset
    - Verify each chip's `data-filter-type` and `data-filter-value` correspond to valid filter types/values
    - **Validates: Requirements 3.1**

  - [ ]* 5.3 Write property test for active filter count accuracy (Property 7)
    - **Property 7: Active Filter Count Accuracy**
    - Generate random active filter sets
    - Verify displayed count equals total active filter values across all groups
    - Verify count is zero when no filters active, "Clear all" visible iff count > 0
    - **Validates: Requirements 3.6**

  - [x] 5.4 Create `docs/assets/css/components/filter-bar.css`
    - Style `.filter-bar` as horizontal flex container with `gap: var(--spacing-sm)`
    - Style `.tag-chip` as pill-shaped button with `border-radius: var(--radius-full)`
    - Style `.tag-chip.active` with filled background and contrasting text
    - Style `.filter-bar-actions` for "Clear all" button and active count badge
    - Mobile (≤768px): horizontally scrollable with momentum scrolling (`-webkit-overflow-scrolling: touch`)
    - _Requirements: 3.3, 3.4, 8.2_

- [x] 6. Extend SearchManager with filter helper methods and badge click handling
  - [x] 6.1 Add `getActiveFilterCount()` and `getActiveFiltersByGroup()` methods to `SearchManager` in `docs/assets/js/modules/search.js`
    - `getActiveFilterCount()` returns total number of active filter values across all groups
    - `getActiveFiltersByGroup()` returns `Map<filterType, count>` for sidebar badge display
    - _Requirements: 3.6, 6.2_

  - [ ]* 6.2 Write property test for filter toggle round-trip (Property 5)
    - **Property 5: Filter Toggle Round-Trip**
    - Generate random filter type/value pairs
    - Toggle filter on then off, verify `activeFilters` returns to original state
    - **Validates: Requirements 3.2, 6.4**

  - [ ]* 6.3 Write property test for badge click to filter mapping (Property 6)
    - **Property 6: Badge Click to Filter Mapping**
    - Generate badge elements with `data-system`, `data-rom`, `data-difficulty` attributes
    - Verify clicking activates correct filter type and value in `activeFilters`
    - **Validates: Requirements 3.5**

- [x] 7. Improve sidebar filter UX
  - [x] 7.1 Modify `UIManager.renderFilterOptions()` in `docs/assets/js/modules/ui.js`
    - Display match count next to each filter option label (e.g., "GBA (12)")
    - Display active selection count badge on filter group headers
    - Auto-expand filter groups that have active filters, collapse others by default
    - _Requirements: 6.1, 6.2, 6.5_


  - [ ]* 7.2 Write property test for filter option match counts (Property 12)
    - **Property 12: Filter Option Match Counts**
    - Generate manifest datasets, compute expected counts per filter value
    - Verify displayed count equals number of matching hacks for each filter option
    - **Validates: Requirements 6.1**

  - [ ]* 7.3 Write property test for filter group active count badges (Property 13)
    - **Property 13: Filter Group Active Count Badges**
    - Generate active filter sets, verify each group header badge shows correct count
    - Verify badge absent when no filters in group are active
    - **Validates: Requirements 6.2**

  - [ ]* 7.4 Write property test for sidebar auto-expand on active filter (Property 14)
    - **Property 14: Sidebar Auto-Expand on Active Filter**
    - Generate filter group states, verify group expanded iff at least one filter active
    - **Validates: Requirements 6.5**

- [x] 8. Checkpoint - Verify filter bar and sidebar enhancements
  - Ensure all property tests pass (`npx vitest --run`)
  - Ensure smoke tests pass (`npm run test:smoke`)
  - Ask the user if questions arise.

- [x] 9. Create CuratedSectionRenderer module and curated sections CSS
  - [x] 9.1 Create `docs/assets/js/modules/curated-sections.js` with `CuratedSectionRenderer` class
    - Implement `constructor(containerEl, systemColors)` storing container and system colors
    - Implement `render(hacks)` rendering "Recently Updated" (sorted by `meta.released` desc) and "Top Rated" (sorted by `meta.rating` desc) sections
    - Each section: `<section class="curated-section">` with header (title + "View All" link) and horizontally scrollable card row
    - Cap each section at 8 cards using `hacks.slice(0, 8)`
    - Reuse `UIManager.createHackCard()` for card rendering, wrapped in `.curated-card-wrapper`
    - Implement `hide()` and `show()` for toggling visibility when filters/search are active
    - Implement `onCardClick(callback)` for card click delegation opening Detail_Panel
    - "View All" link applies corresponding sort to main grid and scrolls to grid
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ]* 9.2 Write property test for curated section size invariant (Property 9)
    - **Property 9: Curated Section Size Invariant**
    - Generate hack arrays of varying lengths (including empty)
    - Verify each section renders at most 8 cards, exactly `min(hacks.length, 8)`
    - **Validates: Requirements 4.3**

  - [x] 9.3 Create `docs/assets/css/components/curated-sections.css`
    - Style `.curated-section` container with bottom margin
    - Style `.curated-header` as flex row with title and "View All" link
    - Style `.curated-scroll` with `overflow-x: auto`, `scroll-snap-type: x mandatory`, `-webkit-overflow-scrolling: touch`
    - Style `.curated-card-wrapper` with fixed width (240px) and `scroll-snap-align: start`
    - Mobile (≤768px): touch-friendly scroll with momentum
    - `prefers-reduced-motion`: disable scroll-snap transitions
    - _Requirements: 4.3, 8.1, 8.4_

- [x] 10. Wire everything into ROMLibraryApp
  - [x] 10.1 Modify `ROMLibraryApp.init()` in `docs/assets/js/modules/library-app.js`
    - Load `systems.json` via `ConfigLoader` and store system colors map
    - Initialize `SortManager`, `FilterBarRenderer`, `CuratedSectionRenderer`
    - Import new modules at top of file
    - _Requirements: 2.1, 5.4_

  - [x] 10.2 Modify `ROMLibraryApp.loadHacks()` and `renderHacks()`
    - After loading manifest data, pass hacks to `CuratedSectionRenderer.render()` and `FilterBarRenderer.render()`
    - Apply `SortManager.sort()` before rendering hack grid
    - Pass `systemColors` to `UIManager.renderHacks()`
    - _Requirements: 4.1, 4.2, 5.3_

  - [x] 10.3 Modify `ROMLibraryApp.setupEventListeners()`
    - Add sort change listener: on sort select change, call `SortManager.setSort()`, re-render grid
    - Add filter bar chip click delegation: toggle filter in `SearchManager`, update filter bar and sidebar, re-render
    - Add card badge click delegation: activate corresponding filter on badge click
    - Add "View All" link handler: apply sort and scroll to grid
    - Hide curated sections when search/filters active, show when cleared
    - _Requirements: 3.2, 3.5, 4.5, 4.6, 4.7, 5.3_

  - [ ]* 10.4 Write property test for curated sections visibility toggle (Property 10)
    - **Property 10: Curated Sections Visibility Toggle**
    - Generate combinations of search text and active filters
    - Verify sections hidden iff at least one filter active OR search text non-empty
    - Verify sections visible when all filters and search cleared
    - **Validates: Requirements 4.6, 4.7**

  - [x] 10.5 Modify `ROMLibraryApp.saveState()` / `restoreState()`
    - Include `sortOption` in persisted state via `StateManager.saveState('library_sort', sortOption)`
    - On restore, validate sort key is recognized; fall back to `'recent'` if invalid
    - Default to `'recent'` sort on initial page load
    - _Requirements: 5.4, 5.5_

  - [ ]* 10.6 Write property test for sort state persistence round-trip (Property 11)
    - **Property 11: Sort State Persistence Round-Trip**
    - Generate valid sort option strings
    - Save via `StateManager.saveState()`, load via `StateManager.loadState()`
    - Verify loaded value matches saved value
    - **Validates: Requirements 5.5**

- [x] 11. Add CSS imports to library page and handle filter sync
  - [x] 11.1 Add CSS `<link>` tags to `docs/library/index.html`
    - Add imports for `curated-sections.css`, `filter-bar.css`, `sort-control.css`
    - Add filter bar container `<div>` above `#hackGrid` in the DOM
    - Add curated sections container `<div>` above the filter bar
    - Add sort control `<select>` in the results header area alongside existing view toggle
    - _Requirements: 3.1, 4.1, 5.1_

  - [x] 11.2 Wire filter bar ↔ sidebar synchronization
    - When a tag chip is clicked, update corresponding sidebar checkbox state
    - When a sidebar checkbox is toggled, update corresponding tag chip selected state
    - When "Clear all" is clicked in filter bar, clear all sidebar checkboxes and `SearchManager.activeFilters`
    - When a removable chip close icon is clicked, deactivate that filter and update sidebar
    - _Requirements: 3.2, 6.3, 6.4_

  - [x] 11.3 Handle mobile responsive behavior
    - At ≤768px: use existing mobile filter sheet instead of sidebar (already exists)
    - At ≤768px: sort control renders as compact dropdown
    - At ≤480px: cards stack vertically with reduced padding
    - Respect `prefers-reduced-motion` across all new components
    - _Requirements: 6.6, 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 12. Final checkpoint - Full validation
  - Ensure all property tests pass (`npx vitest --run`)
  - Ensure smoke tests pass (`npm run test:smoke`)
  - Ensure full test suite passes (`npm test`)
  - Ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property tests use fast-check and run via `npx vitest --run`
- E2E tests use Playwright and run via `npm run test:smoke` or `npm test`
- All code is vanilla JS ES6 modules — no frameworks, no TypeScript, no bundler
- System colors loaded from `config/systems.json` via `ConfigLoader`
- Sort state persisted via `StateManager` with `sessionStorage`
