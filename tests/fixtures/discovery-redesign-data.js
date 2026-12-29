// Deterministic synthetic catalogue for the discovery redesign regression tests.
// Every entry is fictional. No ROMs, patch payloads or images are referenced:
// `images` is empty so cards render the placeholder and make no image requests.
// Shared by the Vitest unit tests (tests/unit/discovery) and the Playwright specs.

function syntheticHack(id, title, system, status, released, rating, tags, difficulty) {
    const baseRom = `Synthetic ${system} Base`;
    return {
        id,
        title,
        file: `synthetic/${id}.bps`,
        type: 'bps',
        baseRom,
        meta: {
            baseRom,
            system,
            status,
            author: `Fixture Author ${id.replace('syn-', '')}`,
            released,
            version: 'v1.0.0',
            rating,
            tags,
            difficulty,
            images: {}
        },
        changelog: `## Overview\n\nSynthetic fixture entry ${id}.`
    };
}

// Input order is alphabetical by title, which is also the order ROMLibraryApp
// produces after loading the manifest. Dates and ratings are all distinct so
// every sort key has exactly one correct order.
export const SYNTHETIC_HACKS = Object.freeze([
    syntheticHack('syn-alpha', 'Aurora Quest', 'GBA', 'Completed', '2025-01-10', 4.1, ['Story'], 'Normal'),
    syntheticHack('syn-bravo', 'Basalt Saga', 'GBC', 'Completed', '2024-06-01', 3.2, ['Hard Mode'], 'Hard'),
    syntheticHack('syn-charlie', 'Cinder Quest', 'GBA', 'Perpetual Beta', '2025-03-15', 4.8, ['Open World'], 'Normal'),
    syntheticHack('syn-delta', 'Dune Tales', 'NDS', 'Completed', '2023-11-20', 2.9, ['Story'], 'Normal'),
    syntheticHack('syn-echo', 'Ember Quest', 'GBC', 'Beta', '2024-12-05', 3.9, ['Open World'], 'Hard'),
    syntheticHack('syn-fox', 'Fjord Legends', 'GBA', 'Beta', '2025-02-01', 4.5, ['Story'], 'Hard'),
    syntheticHack('syn-golf', 'Glacier Run', 'NDS', 'Completed', '2022-08-08', 3.5, ['Hard Mode'], 'Hard'),
    syntheticHack('syn-hotel', 'Harbor Quest', 'GBA', 'Completed', '2023-05-05', 2.1, ['Story'], 'Normal'),
    syntheticHack('syn-india', 'Ivory Path', 'GBC', 'Completed', '2024-09-09', 4.9, ['Open World'], 'Normal'),
    syntheticHack('syn-juliet', 'Jade Realm', 'GBA', 'Beta', '2021-04-04', 1.5, ['Story'], 'Normal')
].map(h => Object.freeze(h)));

export const SORT_KEYS = Object.freeze(['recent', 'top-rated', 'title-az', 'title-za', 'system']);

export const SORT_LABELS = Object.freeze({
    recent: 'Recently Updated',
    'top-rated': 'Top Rated',
    'title-az': 'Title A-Z',
    'title-za': 'Title Z-A',
    system: 'System'
});

// Hand-computed expected orders (ids). `system` assumes a stable sort over
// SYNTHETIC_HACKS in its declared (title) order.
export const EXPECTED_ORDER = Object.freeze({
    recent: ['syn-charlie', 'syn-fox', 'syn-alpha', 'syn-echo', 'syn-india', 'syn-bravo', 'syn-delta', 'syn-hotel', 'syn-golf', 'syn-juliet'],
    'top-rated': ['syn-india', 'syn-charlie', 'syn-fox', 'syn-alpha', 'syn-echo', 'syn-golf', 'syn-bravo', 'syn-delta', 'syn-hotel', 'syn-juliet'],
    'title-az': ['syn-alpha', 'syn-bravo', 'syn-charlie', 'syn-delta', 'syn-echo', 'syn-fox', 'syn-golf', 'syn-hotel', 'syn-india', 'syn-juliet'],
    'title-za': ['syn-juliet', 'syn-india', 'syn-hotel', 'syn-golf', 'syn-fox', 'syn-echo', 'syn-delta', 'syn-charlie', 'syn-bravo', 'syn-alpha'],
    system: ['syn-alpha', 'syn-charlie', 'syn-fox', 'syn-hotel', 'syn-juliet', 'syn-bravo', 'syn-echo', 'syn-india', 'syn-delta', 'syn-golf']
});

export const SYSTEM_BY_ID = Object.freeze(
    Object.fromEntries(SYNTHETIC_HACKS.map(h => [h.id, h.meta.system]))
);

// "Quest" appears only in titles: never in authors, tags, statuses or changelogs.
export const SEARCH_TERM = 'Quest';
export const NO_MATCH_TERM = 'zzqx-no-such-hack';

// Expected results under the default "recent" sort.
export const EXPECTED_RESULTS = Object.freeze({
    quest: ['syn-charlie', 'syn-alpha', 'syn-echo', 'syn-hotel'],
    questGba: ['syn-charlie', 'syn-alpha', 'syn-hotel'],
    questGbaCompleted: ['syn-alpha', 'syn-hotel'],
    questGbaCompletedTitleZa: ['syn-hotel', 'syn-alpha'],
    questNds: []
});

export const CURATED_LIMIT = 8;
