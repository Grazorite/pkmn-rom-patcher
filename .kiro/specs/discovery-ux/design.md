# Design Document: Discovery UX

## Overview

This design enhances the UROMM ROM Library page (`docs/library/index.html`) with a Hackdex-inspired curated browsing experience. The changes touch the existing `ROMLibraryApp`, `UIManager`, and `SearchManager` classes, plus introduce new CSS component files and a small set of new JS modules — all vanilla ES6, no frameworks.

The core additions are:

1. Enhanced card layout with cover art, summary text, version/status badges, and system-colored accents
2. A horizontal Filter Bar of clickable Tag Chips above the hack grid
3. Curated sections ("Recently Updated", "Top Rated") as horizontally scrollable card rows
4. Sort controls (dropdown) in the results header
5. Improved sidebar filter UX with counts, active badges, and auto-expand
6. Responsive adaptations for mobile (≤768px) and small mobile (≤480px)

All data comes from the existing `manifest.json` (loaded by `ManifestLoader`). System colors come from `config/systems.json` (loaded by `ConfigLoader`). State persistence uses the existing `StateManager` with `sessionStorage`.

## Architecture

The feature extends the existing library page architecture rather than replacing it. The current flow is:

```
ManifestLoader.load() → ROMLibraryApp.loadHacks() → SearchManager.search/applyFilters → UIManager.renderHacks()
```

The enhanced flow adds two new concerns:

```mermaid
graph TD
    A[ManifestLoader.load] --> B[ROMLibraryApp.loadHacks]
    B --> C[SortManager.sort]
    C --> D[SearchManager.search/applyFilters]
    D --> E{Filters/Search active?}
    E -->|No| F[CuratedSectionRenderer.render]
    E -->|Yes| G[Hide curated sections]
    E --> H[UIManager.renderHacks - enhanced cards]
    B --> I[FilterBarRenderer.render]
    I --> J[Tag chip click → SearchManager.setFilter]
    J --> D
```

### Key Design Decisions

1. **Extend, don't replace**: `UIManager.createHackCard()` is modified in-place to add summary text, version/status badges, and system accent. No new card class.
2. **New modules for new concerns**: `SortManager`, `CuratedSectionRenderer`, and `FilterBarRenderer` are new ES6 modules in `docs/assets/js/modules/`. They're small, focused classes.
3. **System colors via inline CSS custom properties**: Each card gets `style="--card-system-color: #6A5ACD"` set at render time. CSS rules consume this variable. This avoids generating per-system CSS classes.
4. **Sort state in SessionStorage**: `StateManager.saveState('library_sort', sortOption)` persists the selected sort across navigation.
5. **Curated sections are pure rendering**: They read from the same manifest data, apply their own sort, and render a capped (8 items) horizontal row. No separate data fetch.

## Components and Interfaces

### Modified Components

#### `UIManager` (`docs/assets/js/modules/ui.js`)

Modified methods:

- `createHackCard(hack, systemColors)` — accepts optional `systemColors` map. Adds:
  - `--card-system-color` inline CSS property from `systemColors[hack.meta.system]`
  - Summary text (extracted from `hack.changelog`, first paragraph after "## Overview", stripped to plain text, truncated to 120 chars)
  - Version badge (`renderBadge('version', hack.meta.version)`)
  - Status badge (already exists as `status-indicator`, kept as-is)
- `renderHacks(hacks, viewMode, append, systemColors)` — passes `systemColors` through to card creation
- `renderFilterOptions(filterType, options, matchCounts)` — adds match count display next to each option label

#### `SearchManager` (`docs/assets/js/modules/search.js`)

Modified methods:

- `generateFilterOptions(data)` — already returns `Map<string, number>` with counts (confirmed at line ~140). No change needed; counts are already computed.
- `getActiveFilterCount()` — new method returning total number of active filter values across all groups
- `getActiveFiltersByGroup()` — new method returning `Map<filterType, count>` for sidebar badge display

#### `ROMLibraryApp` (`docs/assets/js/modules/library-app.js`)

Modified methods:

- `init()` — loads `systems.json` via `ConfigLoader`, initializes `SortManager`, `FilterBarRenderer`, `CuratedSectionRenderer`
- `loadHacks()` — after loading, passes data to curated section renderer and filter bar renderer
- `renderHacks()` — applies sort before rendering, passes system colors to UIManager
- `setupEventListeners()` — adds sort change listener, filter bar click delegation, card badge click delegation
- `saveState()` / `restoreState()` — includes sort option in persisted state

### New Components

#### `SortManager` (`docs/assets/js/modules/sort-manager.js`)

```js
export class SortManager {
    constructor() { this.currentSort = 'recent'; }
    sort(hacks, sortKey) → hack[]
    getSortOptions() → [{key, label}]
    setSort(sortKey)
    getCurrentSort() → string
}
```

Sort options:

| Key | Label | Logic |
|-----|-------|-------|
| `recent` | Recently Updated | `meta.released` descending (date parse) |
| `top-rated` | Top Rated | `meta.rating` descending |
| `title-az` | Title A-Z | `title` localeCompare ascending |
| `title-za` | Title Z-A | `title` localeCompare descending |
| `system` | System | `meta.system` alphabetical grouping |

#### `CuratedSectionRenderer` (`docs/assets/js/modules/curated-sections.js`)

```js
export class CuratedSectionRenderer {
    constructor(containerEl, systemColors) {}
    render(hacks) — renders "Recently Updated" and "Top Rated" sections
    hide() — hides sections (when filters/search active)
    show() — shows sections (when filters/search cleared)
    onCardClick(callback) — registers click handler for cards in curated sections
}
```

Each section is a `<section class="curated-section">` containing:

- Header with title and "View All" link
- Horizontally scrollable `<div class="curated-scroll">` with up to 8 compact cards
- Cards reuse `UIManager.createHackCard()` output but wrapped in a fixed-width container

#### `FilterBarRenderer` (`docs/assets/js/modules/filter-bar.js`)

```js
export class FilterBarRenderer {
    constructor(containerEl) {}
    render(filterOptions, activeFilters) — renders tag chips from most common tags/systems/statuses
    update(activeFilters) — updates selected state of chips, shows active count + "Clear all"
    onChipClick(callback) — registers click handler
    onClearAll(callback) — registers clear all handler
}
```

The filter bar renders as `<div class="filter-bar">` inserted above `#hackGrid` in the DOM. Tag chips are `<button class="tag-chip" data-filter-type="system" data-filter-value="GBA">`.

### New CSS Components

#### `docs/assets/css/components/curated-sections.css`

- `.curated-section` — section container with bottom margin
- `.curated-header` — flex row with title and "View All" link
- `.curated-scroll` — horizontal scroll container with `overflow-x: auto`, `scroll-snap-type: x mandatory`, `-webkit-overflow-scrolling: touch`
- `.curated-card-wrapper` — fixed-width wrapper (240px) with `scroll-snap-align: start`
- Mobile (≤768px): touch-friendly scroll, momentum scrolling
- `prefers-reduced-motion`: disables scroll-snap transitions

#### `docs/assets/css/components/filter-bar.css`

- `.filter-bar` — horizontal flex container with `overflow-x: auto` on mobile, `gap: var(--spacing-sm)`
- `.tag-chip` — pill-shaped button with `border-radius: var(--radius-full)`, transparent bg by default
- `.tag-chip.active` — filled background with contrasting text
- `.filter-bar-actions` — "Clear all" button and active count badge
- Mobile (≤768px): horizontally scrollable with momentum

#### `docs/assets/css/components/sort-control.css`

- `.sort-control` — container in results header
- `.sort-select` — styled `<select>` dropdown matching existing UI
- Mobile (≤768px): compact dropdown, no button group

#### Modifications to `docs/assets/css/components/hack-grid.css`

- `.hack-card` — add `border-left: 3px solid var(--card-system-color, var(--accent))` for system accent
- `.hack-card:hover` — add `box-shadow` using `var(--card-system-color)` with low opacity
- `.hack-card-summary` — new class for 2-line truncated summary text (`-webkit-line-clamp: 2`)
- `.hack-card-summary` hidden in `.grid-view` mode
- Mobile (≤480px): reduced image height, smaller fonts (already partially handled)

## Data Models

### Existing Data (no changes to manifest schema)

The manifest already contains all needed fields:

```typescript
// Conceptual shape — actual code is vanilla JS
interface Hack {
    id: string;
    title: string;
    file: string;
    type: string;
    baseRom: string;
    meta: {
        baseRom: string;
        system: string;        // "GBA", "GBC", etc.
        status: string;        // "Completed", "Perpetual Beta", etc.
        author: string;
        released: string;      // ISO date "2025-11-03"
        version: string;       // "v11.010"
        rating: number;        // 0-5
        tags: string[];
        difficulty: string;
        images: {
            boxArt?: string;   // URL
            banner?: string;   // URL
        };
        // ... other fields
    };
    changelog?: string;        // Markdown string with "## Overview" section
}
```

### System Colors (from `config/systems.json`, loaded at runtime)

```typescript
interface SystemColors {
    [abbreviation: string]: {
        name: string;
        colors: {
            primary: string;   // e.g., "#6A5ACD" for GBA
            secondary: string;
            text: string;
        };
    };
}
```

### Sort State (persisted via StateManager)

```typescript
interface LibraryState {
    // Existing fields
    search: string;
    filters: { [filterType: string]: string[] };
    viewMode: 'card' | 'grid';
    scrollPosition: number;
    // New field
    sortOption: string;  // 'recent' | 'top-rated' | 'title-az' | 'title-za' | 'system'
}
```

### Summary Text Extraction

Summary text is derived at render time (not stored):

```
Input:  hack.changelog (markdown string)
Step 1: Find "## Overview" heading
Step 2: Take text until next "##" heading or end
Step 3: Strip markdown syntax and HTML tags
Step 4: Truncate to 120 characters + ellipsis
Output: Plain text string or empty string
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Card Image Fallback Chain

*For any* hack object, the rendered card image source SHALL follow the fallback chain: if `meta.images.boxArt` exists, use it; else if `meta.images.banner` exists, use it; else render a styled placeholder with the hack title. No other image source shall appear.

**Validates: Requirements 1.1, 1.2**

### Property 2: Card Metadata Completeness

*For any* hack object with non-null `meta`, the rendered card HTML SHALL contain the hack's `title`, `meta.author` (or "Unknown"), a version badge if `meta.version` is present, and all existing badge types (rom, system, difficulty). The summary text area SHALL be present (possibly empty).

**Validates: Requirements 1.3, 1.5**

### Property 3: System Color Application

*For any* hack with a `meta.system` value that exists in `systems.json`, the rendered card's inline style SHALL set `--card-system-color` to that system's `colors.primary` value. For any hack with an unknown or missing system, the card SHALL NOT set `--card-system-color` (allowing CSS fallback to `var(--accent)`).

**Validates: Requirements 2.1, 2.3, 2.4**

### Property 4: Filter Bar Chip Generation

*For any* manifest dataset, the filter bar SHALL render tag chips for the most frequently occurring tags, systems, and statuses. The set of rendered chips SHALL be a subset of the values present in the dataset, and each chip's `data-filter-type` and `data-filter-value` attributes SHALL correspond to valid filter types and values in `SearchManager.activeFilters`.

**Validates: Requirements 3.1**

### Property 5: Filter Toggle Round-Trip

*For any* filter type and value, toggling the filter on (via tag chip click or checkbox) then toggling it off SHALL return `SearchManager.activeFilters` to its original state. The filter bar chip selected state and sidebar checkbox checked state SHALL be consistent with `activeFilters` after each toggle.

**Validates: Requirements 3.2, 6.4**

### Property 6: Badge Click to Filter Mapping

*For any* badge element on a card with a `data-system`, `data-rom`, or `data-difficulty` attribute, clicking it SHALL activate the corresponding filter in `SearchManager.activeFilters` with the correct filter type and value derived from the badge's data attributes.

**Validates: Requirements 3.5**

### Property 7: Active Filter Count Accuracy

*For any* set of active filters in `SearchManager.activeFilters`, the filter bar SHALL display a count equal to the total number of active filter values across all groups. The count SHALL be zero when no filters are active, and the "Clear all" button SHALL be visible if and only if the count is greater than zero.

**Validates: Requirements 3.6**

### Property 8: Sort Correctness

*For any* non-empty array of hacks and any valid sort option, `SortManager.sort(hacks, sortKey)` SHALL return the hacks in the correct order: "recent" by `meta.released` descending, "top-rated" by `meta.rating` descending, "title-az" by `title` ascending (locale-aware), "title-za" by `title` descending, "system" by `meta.system` alphabetical. The output array SHALL contain exactly the same elements as the input.

**Validates: Requirements 4.1, 4.2, 5.3**

### Property 9: Curated Section Size Invariant

*For any* array of hacks (including empty), each curated section SHALL render at most 8 cards. The number of rendered cards SHALL equal `min(hacks.length, 8)`.

**Validates: Requirements 4.3**

### Property 10: Curated Sections Visibility Toggle

*For any* combination of search text and active filters, the curated sections SHALL be hidden if and only if at least one filter is active OR the search text is non-empty. Clearing all filters and search text SHALL make curated sections visible again.

**Validates: Requirements 4.6, 4.7**

### Property 11: Sort State Persistence Round-Trip

*For any* valid sort option, saving it via `StateManager.saveState('library_sort', option)` and then loading it via `StateManager.loadState('library_sort')` SHALL return the same sort option string.

**Validates: Requirements 5.5**

### Property 12: Filter Option Match Counts

*For any* manifest dataset, the count displayed next to each filter option SHALL equal the number of hacks in the dataset that match that filter value. The sum of counts for a filter group MAY exceed the total hack count (since hacks can match multiple values in array-type filters like tags).

**Validates: Requirements 6.1**

### Property 13: Filter Group Active Count Badges

*For any* set of active filters, each sidebar filter group header SHALL display a badge showing the number of active selections within that group. The badge SHALL be absent (or show 0) when no filters in that group are active.

**Validates: Requirements 6.2**

### Property 14: Sidebar Auto-Expand on Active Filter

*For any* filter group, the group SHALL be in expanded state if and only if at least one filter within that group is active. Groups with no active filters SHALL remain collapsed.

**Validates: Requirements 6.5**

### Property 15: Summary Text Extraction and Formatting

*For any* changelog string, the extracted summary SHALL be plain text (no HTML tags, no markdown syntax characters like `#`, `*`, `_`, `` ` ``). If the changelog contains an "## Overview" section, the summary SHALL be derived from the first paragraph of that section. The summary SHALL be at most 120 characters; if the source text exceeds 120 characters, it SHALL be truncated with an appended ellipsis ("…"). If the changelog is absent or has no "## Overview" section, the summary SHALL be an empty string.

**Validates: Requirements 7.1, 7.2, 7.3, 7.4**

## Error Handling

### System Color Loading Failure

- If `ConfigLoader.load('systems.json')` fails, log a console warning and proceed without system accents. Cards render with the default `--accent` CSS variable fallback. No user-facing error.

### Manifest Loading Failure

- Already handled by `ManifestLoader` with retry logic and error display. No changes needed. Curated sections and filter bar simply don't render if no data is available.

### Invalid Sort Option in Session State

- If `StateManager.loadState('library_sort')` returns an unrecognized sort key, fall back to `'recent'` (default). Log a console warning.

### Malformed Changelog for Summary Extraction

- If `hack.changelog` is not a string, return empty summary. If the "## Overview" regex match fails, return empty summary. Never throw during summary extraction.

### Missing or Null Metadata Fields

- All card rendering guards against null/undefined with optional chaining (`?.`) and fallback values, matching the existing pattern in `UIManager.createHackCard()` (line 53 of `ui.js`).
- Version badge: if `meta.version` is falsy, `renderBadge()` returns empty string (existing behavior at line 3 of `badge-renderer.js`).
- Rating: if `meta.rating` is 0 or undefined, hack still appears in "Top Rated" section but sorted to the end.

### Filter Bar Overflow

- If the manifest contains a very large number of unique tags, the filter bar caps displayed chips at a reasonable limit (e.g., top 20 most common). Remaining filters are accessible via the sidebar.

## Testing Strategy

### Property-Based Testing

Use [fast-check](https://github.com/dubzzz/fast-check) as the property-based testing library. It runs natively in Node.js and integrates with Playwright's test runner or a standalone Vitest/Jest setup.

Each correctness property above maps to a single property-based test with a minimum of 100 iterations. Tests generate random hack objects, filter states, and changelog strings to validate universal properties.

Test tag format: `Feature: discovery-ux, Property {N}: {title}`

Key generators needed:

- `arbitraryHack()` — generates random hack objects with valid manifest structure
- `arbitraryChangelog()` — generates random markdown strings with/without "## Overview" sections
- `arbitraryFilterState()` — generates random active filter combinations
- `arbitrarySortKey()` — generates one of the 5 valid sort keys

### Unit Testing (Playwright E2E)

Unit tests complement property tests by covering specific examples, integration points, and visual behaviors that property tests can't reach:

- Curated section "View All" click applies correct sort and scrolls to grid (Req 4.5)
- Sort control defaults to "Recently Updated" on fresh page load (Req 5.4)
- Mobile filter sheet used instead of sidebar at ≤768px (Req 6.6)
- Card image height reduces at ≤480px viewport (Req 1.6)
- Hover glow uses system color (Req 2.2) — visual regression test
- Grid view hides summary text (Req 7.5)
- `prefers-reduced-motion` disables animations (Req 8.4)
- Curated section card click opens detail panel (Req 4.4)
- Sort control renders as dropdown on mobile (Req 8.5)

### Test Execution

- Property tests: `npx vitest --run` (single execution, no watch mode)
- E2E tests: `npm run test:smoke` for critical paths, `npm test` for full suite
- All tests must pass before merging any discovery-ux changes
