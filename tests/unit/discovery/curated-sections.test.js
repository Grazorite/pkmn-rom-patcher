// CuratedSectionRenderer regression tests (.kiro/specs/discovery-ux/design.md Property 9, Req 4.1-4.7).
// Vitest runs in the node environment without a DOM library, so the container
// is a minimal stub and rendered HTML is inspected as a string.
import { describe, it, expect, vi } from 'vitest';
import { CuratedSectionRenderer } from '../../../docs/assets/js/modules/curated-sections.js';
import {
    SYNTHETIC_HACKS,
    EXPECTED_ORDER,
    CURATED_LIMIT
} from '../../fixtures/discovery-redesign-data.js';

function createContainer() {
    const listeners = [];
    return {
        innerHTML: '',
        style: { display: '' },
        listeners,
        addEventListener(type, handler) {
            listeners.push({ type, handler });
        }
    };
}

const cardFn = hack => `<div class="hack-card" data-hack-id="${hack.id}"></div>`;

function parseSections(html) {
    const sections = [];
    const sectionRe = /<section class="curated-section" data-section-key="([^"]+)">([\s\S]*?)<\/section>/g;
    for (const [, key, body] of html.matchAll(sectionRe)) {
        sections.push({
            key,
            title: body.match(/<h2 class="curated-title">([^<]*)<\/h2>/)?.[1],
            viewAllKey: body.match(/class="curated-view-all" data-sort-key="([^"]+)"/)?.[1],
            ids: [...body.matchAll(/data-hack-id="([^"]+)"/g)].map(m => m[1]),
            wrappers: (body.match(/class="curated-card-wrapper"/g) || []).length
        });
    }
    return sections;
}

function fakeClick(matches) {
    return {
        target: { closest: selector => matches[selector] ?? null },
        preventDefault: vi.fn()
    };
}

function dispatchClick(container, event) {
    for (const { type, handler } of container.listeners) {
        if (type === 'click') handler(event);
    }
}

function makeHacks(count) {
    return Array.from({ length: count }, (_, i) => ({
        id: `gen-${i}`,
        title: `Generated ${String(i).padStart(2, '0')}`,
        meta: { released: `2024-01-${String(1 + i).padStart(2, '0')}`, rating: (i % 5) + 0.5 }
    }));
}

describe('CuratedSectionRenderer.render', () => {
    it('renders Recently Updated then Top Rated, each with a View All link for its sort', () => {
        const container = createContainer();
        new CuratedSectionRenderer(container, {}).render([...SYNTHETIC_HACKS], cardFn);

        const sections = parseSections(container.innerHTML);
        expect(sections.map(s => s.key)).toEqual(['recent', 'top-rated']);
        expect(sections.map(s => s.title)).toEqual(['Recently Updated', 'Top Rated']);
        expect(sections.map(s => s.viewAllKey)).toEqual(['recent', 'top-rated']);
    });

    it('orders each row by its sort and caps it at 8 cards', () => {
        expect(SYNTHETIC_HACKS.length).toBeGreaterThan(CURATED_LIMIT);
        const container = createContainer();
        new CuratedSectionRenderer(container, {}).render([...SYNTHETIC_HACKS], cardFn);

        const [recent, topRated] = parseSections(container.innerHTML);
        expect(recent.ids).toEqual(EXPECTED_ORDER.recent.slice(0, CURATED_LIMIT));
        expect(topRated.ids).toEqual(EXPECTED_ORDER['top-rated'].slice(0, CURATED_LIMIT));
        expect(recent.wrappers).toBe(CURATED_LIMIT);
        expect(topRated.wrappers).toBe(CURATED_LIMIT);
    });

    it('renders min(n, 8) cards per row for catalogues of 1 to 12 hacks', () => {
        for (let n = 1; n <= 12; n++) {
            const container = createContainer();
            new CuratedSectionRenderer(container, {}).render(makeHacks(n), cardFn);
            const sections = parseSections(container.innerHTML);
            expect(sections).toHaveLength(2);
            for (const section of sections) {
                expect(section.ids, `n=${n}, section=${section.key}`).toHaveLength(Math.min(n, CURATED_LIMIT));
            }
        }
    });

    it('clears the container for an empty or non-array catalogue', () => {
        for (const input of [[], null, undefined, 'nope']) {
            const container = createContainer();
            container.innerHTML = '<p>stale</p>';
            new CuratedSectionRenderer(container, {}).render(input, cardFn);
            expect(container.innerHTML).toBe('');
        }
    });

    it('passes each hack and the system colours map to the card factory', () => {
        const systemColors = { GBA: { colors: { primary: '#123456' } } };
        const factory = vi.fn(cardFn);
        new CuratedSectionRenderer(createContainer(), systemColors).render([...SYNTHETIC_HACKS], factory);

        expect(factory).toHaveBeenCalledTimes(CURATED_LIMIT * 2);
        for (const [hack, colors] of factory.mock.calls) {
            expect(SYNTHETIC_HACKS).toContain(hack);
            expect(colors).toBe(systemColors);
        }
    });

    it('falls back to a minimal card carrying data-hack-id when no factory is given', () => {
        const container = createContainer();
        new CuratedSectionRenderer(container, null).render([...SYNTHETIC_HACKS]);
        const [recent] = parseSections(container.innerHTML);
        expect(recent.ids).toEqual(EXPECTED_ORDER.recent.slice(0, CURATED_LIMIT));
    });

    it('does not reorder the caller\'s array', () => {
        const input = [...SYNTHETIC_HACKS];
        const before = input.map(h => h.id);
        new CuratedSectionRenderer(createContainer(), {}).render(input, cardFn);
        expect(input.map(h => h.id)).toEqual(before);
    });

    it('does nothing without a container', () => {
        expect(() => new CuratedSectionRenderer(null, {}).render([...SYNTHETIC_HACKS], cardFn)).not.toThrow();
    });
});

describe('CuratedSectionRenderer visibility (Req 4.6, 4.7)', () => {
    it('hide() sets display none and show() restores the stylesheet value', () => {
        const container = createContainer();
        const renderer = new CuratedSectionRenderer(container, {});
        renderer.hide();
        expect(container.style.display).toBe('none');
        renderer.show();
        expect(container.style.display).toBe('');
    });

    it('hide() and show() are safe without a container', () => {
        const renderer = new CuratedSectionRenderer(null, {});
        expect(() => { renderer.hide(); renderer.show(); }).not.toThrow();
    });
});

describe('CuratedSectionRenderer click delegation (Req 4.4, 4.5)', () => {
    function rendered() {
        const container = createContainer();
        const renderer = new CuratedSectionRenderer(container, {});
        renderer.render([...SYNTHETIC_HACKS], cardFn);
        return { container, renderer };
    }

    it('a card click reports the hack id', () => {
        const { container, renderer } = rendered();
        const onCard = vi.fn();
        renderer.onCardClick(onCard);

        const event = fakeClick({ '.hack-card': { dataset: { hackId: 'syn-charlie' } } });
        dispatchClick(container, event);

        expect(onCard).toHaveBeenCalledTimes(1);
        expect(onCard).toHaveBeenCalledWith('syn-charlie');
        expect(event.preventDefault).toHaveBeenCalled();
    });

    it('a View All click reports the section sort key and prevents navigation', () => {
        const { container, renderer } = rendered();
        const onViewAll = vi.fn();
        renderer.onViewAll(onViewAll);

        const event = fakeClick({ '.curated-view-all': { dataset: { sortKey: 'top-rated' } } });
        dispatchClick(container, event);

        expect(onViewAll).toHaveBeenCalledTimes(1);
        expect(onViewAll).toHaveBeenCalledWith('top-rated');
        expect(event.preventDefault).toHaveBeenCalled();
    });

    it('binds once across rerenders and leaves badge clicks to the filter handler', () => {
        const { container, renderer } = rendered();
        const onCard = vi.fn();
        const onViewAll = vi.fn();
        renderer.onCardClick(onCard);
        renderer.onViewAll(onViewAll);
        renderer.render([...SYNTHETIC_HACKS], cardFn);
        const card = { '.hack-card': { dataset: { hackId: 'syn-charlie' } } };
        dispatchClick(container, fakeClick({ ...card, '.badge': {} }));
        expect(onCard).not.toHaveBeenCalled();
        dispatchClick(container, fakeClick(card));
        dispatchClick(container, fakeClick({ '.curated-view-all': { dataset: { sortKey: 'recent' } } }));
        expect(onCard).toHaveBeenCalledTimes(1);
        expect(onViewAll).toHaveBeenCalledTimes(1);
    });

    it('clicks are ignored safely when no callbacks are registered', () => {
        const { container } = rendered();
        expect(() => {
            dispatchClick(container, fakeClick({ '.hack-card': { dataset: { hackId: 'syn-alpha' } } }));
            dispatchClick(container, fakeClick({ '.curated-view-all': { dataset: { sortKey: 'recent' } } }));
            dispatchClick(container, fakeClick({}));
        }).not.toThrow();
    });
});
