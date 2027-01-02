// Curated section rendering for ROM library discovery UX
import { SortManager } from './sort-manager.js';

const MAX_CARDS = 8;

const SECTIONS = [
    { key: 'recent', title: 'Recently Updated', sortKey: 'recent' },
    { key: 'top-rated', title: 'Top Rated', sortKey: 'top-rated' }
];

export class CuratedSectionRenderer {
    constructor(containerEl, systemColors) {
        this.container = containerEl;
        this.systemColors = systemColors || {};
        this.sortManager = new SortManager();
        this.cardClickCallback = null;
        this.viewAllCallback = null;
        this._bindEvents();
    }

    render(hacks, createCardFn) {
        if (!this.container) return;
        if (!Array.isArray(hacks) || hacks.length === 0) {
            this.container.innerHTML = '';
            return;
        }

        const sectionsHtml = SECTIONS.map(section => {
            const sorted = this.sortManager.sort(hacks, section.sortKey);
            const capped = sorted.slice(0, MAX_CARDS);
            const cardsHtml = capped.map(hack => {
                const cardHtml = createCardFn
                    ? createCardFn(hack, this.systemColors)
                    : `<div class="hack-card" data-hack-id="${hack.id}">${hack.title}</div>`;
                return `<div class="curated-card-wrapper">${cardHtml}</div>`;
            }).join('');

            return `
                <section class="curated-section" data-section-key="${section.sortKey}">
                    <div class="curated-header">
                        <h2 class="curated-title">${section.title}</h2>
                        <a href="#" class="curated-view-all" data-sort-key="${section.sortKey}">
                            View All <i data-lucide="arrow-right" width="16" height="16"></i>
                        </a>
                    </div>
                    <div class="curated-scroll">${cardsHtml}</div>
                </section>`;
        }).join('');

        this.container.innerHTML = sectionsHtml;
        this._initIcons();
    }

    hide() {
        if (this.container) {
            this.container.style.display = 'none';
        }
    }

    show() {
        if (this.container) {
            this.container.style.display = '';
        }
    }

    onCardClick(callback) {
        this.cardClickCallback = callback;
    }

    onViewAll(callback) {
        this.viewAllCallback = callback;
    }

    _bindEvents() {
        if (!this.container) return;

        // Card click delegation
        this.container.addEventListener('click', (e) => {
            if (e.target.closest('.badge')) return;
            const card = e.target.closest('.hack-card');
            if (card && this.cardClickCallback) {
                const hackId = card.dataset.hackId;
                if (hackId) {
                    e.preventDefault();
                    this.cardClickCallback(hackId);
                }
                return;
            }

            const viewAllLink = e.target.closest('.curated-view-all');
            if (viewAllLink) {
                e.preventDefault();
                const sortKey = viewAllLink.dataset.sortKey;
                if (sortKey && this.viewAllCallback) {
                    this.viewAllCallback(sortKey);
                }
            }
        });
    }

    _initIcons() {
        try {
            if (typeof lucide !== 'undefined') {
                lucide.createIcons({ nameAttr: 'data-lucide' });
            }
        } catch (err) {
            console.warn('CuratedSectionRenderer: Failed to initialize icons', err);
        }
    }
}
