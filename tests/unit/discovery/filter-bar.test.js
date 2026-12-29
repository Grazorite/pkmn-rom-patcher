// FilterBarRenderer regression tests (.kiro/specs/discovery-ux/design.md Properties 4 and 7, Req 3.1, 3.3, 3.6, 6.3).
// Vitest runs in the node environment without a DOM library, so the container
// is a minimal stub and render() output is inspected as a string.
// update() needs querySelectorAll on real elements and is covered by the
// Playwright spec tests/integration/discovery-redesign.spec.js.
import { describe, it, expect, vi } from 'vitest';
import { FilterBarRenderer } from '../../../docs/assets/js/modules/filter-bar.js';
import { SYNTHETIC_HACKS } from '../../fixtures/discovery-redesign-data.js';

function createContainer() {
    const listeners = [];
    return {
        innerHTML: '',
        listeners,
        addEventListener(type, handler) {
            listeners.push({ type, handler });
        }
    };
}

function countBy(values) {
    const map = new Map();
    for (const value of values) map.set(value, (map.get(value) || 0) + 1);
    return map;
}

// Same shape as SearchManager.generateFilterOptions(): filter type -> Map<value, count>.
function optionsFromFixtures() {
    return {
        baseRom: countBy(SYNTHETIC_HACKS.map(h => h.meta.baseRom)),
        system: countBy(SYNTHETIC_HACKS.map(h => h.meta.system)),
        status: countBy(SYNTHETIC_HACKS.map(h => h.meta.status)),
        difficulty: countBy(SYNTHETIC_HACKS.map(h => h.meta.difficulty)),
        tags: countBy(SYNTHETIC_HACKS.flatMap(h => h.meta.tags))
    };
}

function splitHtml(html) {
    const actionsAt = html.indexOf('<div class="filter-bar-actions">');
    return {
        chipsHtml: actionsAt === -1 ? html : html.slice(0, actionsAt),
        actionsHtml: actionsAt === -1 ? '' : html.slice(actionsAt)
    };
}

function parseChips(html) {
    const re = /<button class="tag-chip( active)?" data-filter-type="([^"]+)" data-filter-value="([^"]*)" aria-pressed="(?:true|false)">/g;
    return [...html.matchAll(re)].map(([, active, type, value]) => ({ type, value, active: Boolean(active) }));
}

function parseRemovable(html) {
    const re = /<button class="tag-chip active removable" data-filter-type="([^"]+)" data-filter-value="([^"]*)" aria-label="Remove \2 filter">/g;
    return [...html.matchAll(re)].map(([, type, value]) => ({ type, value }));
}

function renderBar(filterOptions, activeFilters) {
    const container = createContainer();
    const bar = new FilterBarRenderer(container);
    bar.render(filterOptions, activeFilters);
    return { container, bar, ...splitHtml(container.innerHTML) };
}

function fakeClick(matches) {
    return { target: { closest: selector => matches[selector] ?? null } };
}

function dispatchClick(container, event) {
    for (const { type, handler } of container.listeners) {
        if (type === 'click') handler(event);
    }
}

function chipElement(type, value, active) {
    return {
        dataset: { filterType: type, filterValue: value },
        classList: { contains: name => name === 'active' && active }
    };
}

describe('FilterBarRenderer.render chip generation (Property 4)', () => {
    it('renders chips only for system, status and tags, using values present in the data', () => {
        const options = optionsFromFixtures();
        const { chipsHtml } = renderBar(options, {});
        const chips = parseChips(chipsHtml);

        expect(chips.length).toBeGreaterThan(0);
        for (const chip of chips) {
            expect(['system', 'status', 'tags']).toContain(chip.type);
            expect(options[chip.type].has(chip.value)).toBe(true);
        }
        const expectedTotal = options.system.size + options.status.size + options.tags.size;
        expect(chips).toHaveLength(expectedTotal);
    });

    it('orders chips by count descending, then alphabetically', () => {
        const options = {
            system: new Map([['NDS', 2], ['GBA', 5]]),
            status: new Map([['Beta', 2], ['Completed', 5]]),
            tags: new Map([['Story', 3]])
        };
        const chips = parseChips(renderBar(options, {}).chipsHtml);
        expect(chips.map(c => c.value)).toEqual(['Completed', 'GBA', 'Story', 'Beta', 'NDS']);
    });

    it('caps the bar at the 20 most common values', () => {
        const tags = new Map(Array.from({ length: 30 }, (_, i) => [`Tag ${String(i).padStart(2, '0')}`, 100 - i]));
        const chips = parseChips(renderBar({ tags }, {}).chipsHtml);
        expect(chips).toHaveLength(20);
        expect(chips[0].value).toBe('Tag 00');
        expect(chips[19].value).toBe('Tag 19');
    });

    it('skips empty values and tolerates missing option maps', () => {
        const options = { system: new Map([['', 4], ['GBA', 1]]), status: undefined, tags: [] };
        const chips = parseChips(renderBar(options, {}).chipsHtml);
        expect(chips.map(c => c.value)).toEqual(['GBA']);
        expect(parseChips(renderBar(null, {}).chipsHtml)).toEqual([]);
    });

    it('escapes HTML in chip values', () => {
        const { chipsHtml } = renderBar({ tags: new Map([['<img src=x>"&', 1]]) }, {});
        expect(chipsHtml).not.toContain('<img');
        expect(chipsHtml).toContain('data-filter-value="&lt;img src=x&gt;&quot;&amp;"');
    });
});

describe('FilterBarRenderer.render active state (Property 7, Req 3.3, 3.6, 6.3)', () => {
    it('shows no actions, count or Clear all when nothing is active', () => {
        for (const active of [{}, null, { system: new Set() }]) {
            const { actionsHtml, container } = renderBar(optionsFromFixtures(), active);
            expect(actionsHtml).toBe('');
            expect(container.innerHTML).not.toContain('filter-bar-clear');
        }
    });

    it('marks active chips, lists them as removable chips and counts them', () => {
        const active = { system: new Set(['GBA']), status: new Set(['Completed']), tags: new Set() };
        const { chipsHtml, actionsHtml } = renderBar(optionsFromFixtures(), active);

        const activeChips = parseChips(chipsHtml).filter(c => c.active).map(c => `${c.type}:${c.value}`);
        expect(activeChips.sort()).toEqual(['status:Completed', 'system:GBA']);

        const removable = parseRemovable(actionsHtml).map(c => `${c.type}:${c.value}`);
        expect(removable.sort()).toEqual(['status:Completed', 'system:GBA']);

        expect(actionsHtml).toContain('<span class="filter-bar-count">2 active</span>');
        expect(actionsHtml).toContain('<button class="filter-bar-clear">Clear all</button>');
    });

    it('counts active values across every group, including groups without chips', () => {
        const active = { baseRom: new Set(['Synthetic GBA Base']), tags: new Set(['Story', 'Open World']) };
        const { actionsHtml } = renderBar(optionsFromFixtures(), active);
        expect(actionsHtml).toContain('<span class="filter-bar-count">3 active</span>');
        expect(parseRemovable(actionsHtml)).toHaveLength(3);
    });
});

describe('FilterBarRenderer click delegation (Req 3.2, 6.4)', () => {
    it('reports chip type, value and current active state', () => {
        const { container, bar } = renderBar(optionsFromFixtures(), {});
        const onChip = vi.fn();
        bar.onChipClick(onChip);

        dispatchClick(container, fakeClick({ '.tag-chip': chipElement('system', 'GBA', false) }));
        dispatchClick(container, fakeClick({ '.tag-chip': chipElement('status', 'Completed', true) }));

        expect(onChip.mock.calls).toEqual([
            ['system', 'GBA', false],
            ['status', 'Completed', true]
        ]);
    });

    it('reports Clear all clicks', () => {
        const { container, bar } = renderBar(optionsFromFixtures(), { system: new Set(['GBA']) });
        const onClear = vi.fn();
        bar.onClearAll(onClear);

        dispatchClick(container, fakeClick({ '.filter-bar-clear': {} }));
        expect(onClear).toHaveBeenCalledTimes(1);
    });

    it('registers exactly one click listener, however often it renders', () => {
        const { container, bar } = renderBar(optionsFromFixtures(), {});
        bar.render(optionsFromFixtures(), { system: new Set(['GBA']) });
        bar.render(optionsFromFixtures(), {});
        expect(container.listeners.filter(l => l.type === 'click')).toHaveLength(1);
    });

    it('ignores clicks without callbacks or on unrelated targets', () => {
        const { container } = renderBar(optionsFromFixtures(), {});
        expect(() => {
            dispatchClick(container, fakeClick({ '.tag-chip': chipElement('system', 'GBA', false) }));
            dispatchClick(container, fakeClick({ '.filter-bar-clear': {} }));
            dispatchClick(container, fakeClick({}));
        }).not.toThrow();
    });

    it('is inert without a container', () => {
        const bar = new FilterBarRenderer(null);
        expect(() => {
            bar.render(optionsFromFixtures(), {});
            bar.update({});
        }).not.toThrow();
    });
});
