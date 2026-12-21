// SortManager regression tests (.kiro/specs/discovery-ux/design.md Property 8, Req 4.1, 4.2, 5.2, 5.3).
// Runs under Vitest in the default node environment; SortManager has no DOM use.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { SortManager } from '../../../docs/assets/js/modules/sort-manager.js';
import {
    SYNTHETIC_HACKS,
    SORT_KEYS,
    SORT_LABELS,
    EXPECTED_ORDER
} from '../../fixtures/discovery-redesign-data.js';

const ids = list => list.map(h => h.id);

// Deterministic PRNG (mulberry32) so the randomised checks are reproducible.
function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function randomHack(rand, index) {
    const pick = arr => arr[Math.floor(rand() * arr.length)];
    const day = String(1 + Math.floor(rand() * 28)).padStart(2, '0');
    const month = String(1 + Math.floor(rand() * 12)).padStart(2, '0');
    const year = 2018 + Math.floor(rand() * 8);
    return {
        id: `rnd-${index}`,
        title: pick(['Alpha', 'beta', 'Gamma', 'delta', 'Echo', '', undefined]) + `-${Math.floor(rand() * 50)}`,
        meta: rand() < 0.1 ? undefined : {
            released: pick([`${year}-${month}-${day}`, `${year}-${month}-${day}`, '', null, 'not-a-date', undefined]),
            rating: pick([0, 1.5, 2, 3.25, 4, 5, null, undefined, 'n/a']),
            system: pick(['GBA', 'GBC', 'NDS', 'GB', '', undefined])
        }
    };
}

const validDate = v => v != null && v !== '' && !Number.isNaN(Date.parse(v));
const validRating = v => v != null && !Number.isNaN(Number(v));

function assertOrdered(sorted, key) {
    for (let i = 1; i < sorted.length; i++) {
        const a = sorted[i - 1];
        const b = sorted[i];
        if (key === 'recent') {
            const va = validDate(a?.meta?.released);
            const vb = validDate(b?.meta?.released);
            expect(!va && vb, `missing dates sort last (${a.id} before ${b.id})`).toBe(false);
            if (va && vb) expect(Date.parse(a.meta.released)).toBeGreaterThanOrEqual(Date.parse(b.meta.released));
        } else if (key === 'top-rated') {
            const va = validRating(a?.meta?.rating);
            const vb = validRating(b?.meta?.rating);
            expect(!va && vb, `missing ratings sort last (${a.id} before ${b.id})`).toBe(false);
            if (va && vb) expect(Number(a.meta.rating)).toBeGreaterThanOrEqual(Number(b.meta.rating));
        } else if (key === 'title-az') {
            expect((a?.title || '').localeCompare(b?.title || '')).toBeLessThanOrEqual(0);
        } else if (key === 'title-za') {
            expect((a?.title || '').localeCompare(b?.title || '')).toBeGreaterThanOrEqual(0);
        } else if (key === 'system') {
            expect((a?.meta?.system || '').localeCompare(b?.meta?.system || '')).toBeLessThanOrEqual(0);
        }
    }
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe('SortManager defaults and options', () => {
    it('defaults to "recent"', () => {
        expect(new SortManager().getCurrentSort()).toBe('recent');
    });

    it('offers exactly the five spec sort options with spec labels', () => {
        const options = new SortManager().getSortOptions();
        expect(options.map(o => o.key)).toEqual(SORT_KEYS);
        for (const option of options) {
            expect(option.label).toBe(SORT_LABELS[option.key]);
        }
    });

    it('returns a copy of the options so callers cannot change them', () => {
        const manager = new SortManager();
        manager.getSortOptions().pop();
        expect(manager.getSortOptions()).toHaveLength(SORT_KEYS.length);
    });

    it('setSort accepts every valid key', () => {
        const manager = new SortManager();
        for (const key of SORT_KEYS) {
            manager.setSort(key);
            expect(manager.getCurrentSort()).toBe(key);
        }
    });

    it('setSort ignores an unknown key, keeps the current sort and warns', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const manager = new SortManager();
        manager.setSort('title-za');
        manager.setSort('bogus');
        expect(manager.getCurrentSort()).toBe('title-za');
        expect(warn).toHaveBeenCalledTimes(1);
    });
});

describe('SortManager.sort with the synthetic catalogue', () => {
    for (const key of SORT_KEYS) {
        it(`orders "${key}" as expected`, () => {
            const sorted = new SortManager().sort([...SYNTHETIC_HACKS], key);
            expect(ids(sorted)).toEqual(EXPECTED_ORDER[key]);
        });
    }

    it('does not mutate the input array and returns a new array', () => {
        const input = [...SYNTHETIC_HACKS];
        const before = ids(input);
        const sorted = new SortManager().sort(input, 'title-za');
        expect(sorted).not.toBe(input);
        expect(ids(input)).toEqual(before);
    });

    it('falls back to the current sort for an unknown sort key', () => {
        const manager = new SortManager();
        manager.setSort('top-rated');
        expect(ids(manager.sort([...SYNTHETIC_HACKS], 'nope'))).toEqual(EXPECTED_ORDER['top-rated']);
        expect(ids(manager.sort([...SYNTHETIC_HACKS], undefined))).toEqual(EXPECTED_ORDER['top-rated']);
    });

    it('returns an empty array for non-array input', () => {
        const manager = new SortManager();
        expect(manager.sort(null, 'recent')).toEqual([]);
        expect(manager.sort(undefined, 'recent')).toEqual([]);
        expect(manager.sort({ length: 2 }, 'recent')).toEqual([]);
    });

    it('returns an empty array for an empty catalogue', () => {
        expect(new SortManager().sort([], 'recent')).toEqual([]);
    });
});

describe('SortManager.sort with incomplete metadata', () => {
    const sparse = [
        { id: 'no-meta', title: 'Zulu' },
        { id: 'bad-date', title: 'Yankee', meta: { released: 'not-a-date', rating: 'n/a' } },
        { id: 'old', title: 'Xray', meta: { released: '2020-01-01', rating: 1, system: 'GBC' } },
        { id: 'empty', title: '', meta: { released: '', rating: null } },
        { id: 'new', title: 'Whiskey', meta: { released: '2024-01-01', rating: '4.5', system: 'GBA' } },
        { id: 'zero', title: 'Victor', meta: { released: '2022-06-15', rating: 0 } }
    ];

    it('"recent" puts invalid or missing dates last, keeping their input order', () => {
        expect(ids(new SortManager().sort(sparse, 'recent')))
            .toEqual(['new', 'zero', 'old', 'no-meta', 'bad-date', 'empty']);
    });

    it('"top-rated" parses numeric strings, keeps 0 as a rating and puts missing ratings last', () => {
        expect(ids(new SortManager().sort(sparse, 'top-rated')))
            .toEqual(['new', 'old', 'zero', 'no-meta', 'bad-date', 'empty']);
    });

    it('"title-az" treats a missing title as empty and sorts it first', () => {
        expect(ids(new SortManager().sort(sparse, 'title-az'))[0]).toBe('empty');
    });

    it('"system" puts entries without a system first and groups the rest', () => {
        const systems = new SortManager().sort(sparse, 'system').map(h => h.meta?.system || '');
        expect(systems).toEqual(['', '', '', '', 'GBA', 'GBC']);
    });
});

describe('SortManager.sort over seeded random catalogues (Property 8)', () => {
    const ITERATIONS = 200;

    for (const key of SORT_KEYS) {
        it(`"${key}" returns a correctly ordered permutation of its input`, () => {
            const rand = mulberry32(0x5eed + key.length);
            const manager = new SortManager();
            for (let run = 0; run < ITERATIONS; run++) {
                const size = Math.floor(rand() * 25);
                const input = Array.from({ length: size }, (_, i) => randomHack(rand, i));
                const sorted = manager.sort(input, key);

                expect(sorted).toHaveLength(input.length);
                expect(new Set(sorted)).toEqual(new Set(input));
                assertOrdered(sorted, key);
            }
        });
    }
});
