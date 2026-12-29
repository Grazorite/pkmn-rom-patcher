// Filter bar renderer — horizontal tag chip strip above hack grid
// Renders clickable chips for most common tags, systems, and statuses
// Uses event delegation for chip clicks and clear-all actions

const MAX_CHIPS = 20;

export class FilterBarRenderer {
    constructor(containerEl) {
        this.container = containerEl;
        this.chipClickCallback = null;
        this.clearAllCallback = null;
        this._setupDelegation();
    }

    /**
     * Render tag chips from filter options, capped at top 20 most common.
     * @param {Object} filterOptions — keys are filter types, values are Map<value, count>
     * @param {Object} activeFilters — keys are filter types, values are Set<value>
     */
    render(filterOptions, activeFilters) {
        if (!this.container) return;

        const chips = this._collectTopChips(filterOptions);
        const activeCount = this._countActive(activeFilters);

        let html = '<div class="filter-bar-chips">';
        for (const chip of chips) {
            const isActive = activeFilters?.[chip.type]?.has(chip.value);
            html += this._renderChip(chip.type, chip.value, chip.count, isActive);
        }
        html += '</div>';

        html += this._renderActiveSection(activeFilters, activeCount);

        this.container.innerHTML = html;
        this._initIcons();
    }

    /**
     * Update chip selected states, active count, and "Clear all" visibility.
     * @param {Object} activeFilters — keys are filter types, values are Set<value>
     */
    update(activeFilters) {
        if (!this.container) return;

        // Update chip selected states
        const chips = this.container.querySelectorAll('.filter-bar-chips .tag-chip');
        chips.forEach(chip => {
            const type = chip.dataset.filterType;
            const value = chip.dataset.filterValue;
            if (type && value) {
                const isActive = activeFilters?.[type]?.has(value);
                chip.classList.toggle('active', !!isActive);
                chip.setAttribute('aria-pressed', String(!!isActive));
            }
        });

        // Update active filters section
        const activeCount = this._countActive(activeFilters);
        const actionsEl = this.container.querySelector('.filter-bar-actions');

        const focus = actionsEl?.contains(document.activeElement) ? document.activeElement.dataset : null;
        if (activeCount > 0) {
            const activeHtml = this._renderActiveSection(activeFilters, activeCount);
            if (actionsEl) {
                actionsEl.outerHTML = activeHtml;
            } else {
                this.container.insertAdjacentHTML('beforeend', activeHtml);
            }
            this._initIcons();
        } else if (actionsEl) {
            actionsEl.remove();
        }
        if (focus) this.focusChip(focus.filterType, focus.filterValue);
    }

    focusChip(type, value) {
        const chips = [...this.container.querySelectorAll('.tag-chip')];
        const match = chips.find(chip => chip.dataset.filterType === type && chip.dataset.filterValue === value);
        (match || chips[0])?.focus();
    }

    /**
     * Register callback for chip click events.
     * @param {Function} callback — receives (filterType, filterValue, isActive)
     */
    onChipClick(callback) {
        this.chipClickCallback = callback;
    }

    /**
     * Register callback for "Clear all" button click.
     * @param {Function} callback — receives no arguments
     */
    onClearAll(callback) {
        this.clearAllCallback = callback;
    }

    // --- Private methods ---

    _setupDelegation() {
        if (!this.container) return;

        this.container.addEventListener('click', (e) => {
            // Handle chip clicks (both regular and removable)
            const chip = e.target.closest('.tag-chip');
            if (chip) {
                const type = chip.dataset.filterType;
                const value = chip.dataset.filterValue;
                if (type && value && this.chipClickCallback) {
                    const isActive = chip.classList.contains('active');
                    this.chipClickCallback(type, value, isActive);
                }
                return;
            }

            // Handle "Clear all" click
            const clearBtn = e.target.closest('.filter-bar-clear');
            if (clearBtn && this.clearAllCallback) {
                this.clearAllCallback();
            }
        });
    }

    /**
     * Collect top chips across all filter types, sorted by count descending, capped at MAX_CHIPS.
     */
    _collectTopChips(filterOptions) {
        if (!filterOptions) return [];

        const allChips = [];
        // Only include chip-friendly filter types (system, status, tags)
        const chipTypes = ['system', 'status', 'tags'];

        for (const type of chipTypes) {
            const optionMap = filterOptions[type];
            if (!optionMap || typeof optionMap.forEach !== 'function') continue;

            optionMap.forEach((count, value) => {
                if (value) {
                    allChips.push({ type, value, count });
                }
            });
        }

        // Sort by count descending, then alphabetically for ties
        allChips.sort((a, b) => {
            if (b.count !== a.count) return b.count - a.count;
            return a.value.localeCompare(b.value);
        });

        return allChips.slice(0, MAX_CHIPS);
    }

    _renderChip(type, value, count, isActive) {
        const activeClass = isActive ? ' active' : '';
        const countLabel = count != null ? ` <span class="tag-chip-count">${count}</span>` : '';
        return `<button class="tag-chip${activeClass}" data-filter-type="${type}" data-filter-value="${this._escapeHtml(value)}" aria-pressed="${!!isActive}">${this._escapeHtml(value)}${countLabel}</button>`;
    }

    _renderActiveSection(activeFilters, activeCount) {
        if (activeCount === 0) return '';

        let html = '<div class="filter-bar-actions">';

        // Render removable active filter chips
        html += '<div class="filter-bar-active-chips">';
        if (activeFilters) {
            for (const [type, values] of Object.entries(activeFilters)) {
                if (!values || typeof values.forEach !== 'function') continue;
                values.forEach(value => {
                    html += `<button class="tag-chip active removable" data-filter-type="${type}" data-filter-value="${this._escapeHtml(value)}" aria-label="Remove ${this._escapeHtml(value)} filter">`;
                    html += `${this._escapeHtml(value)}`;
                    html += ` <i data-lucide="x" width="12" height="12"></i>`;
                    html += `</button>`;
                });
            }
        }
        html += '</div>';

        // Active count badge and clear all button
        html += `<span class="filter-bar-count">${activeCount} active</span>`;
        html += `<button class="filter-bar-clear">Clear all</button>`;

        html += '</div>';
        return html;
    }

    _countActive(activeFilters) {
        if (!activeFilters) return 0;
        let count = 0;
        for (const values of Object.values(activeFilters)) {
            if (values && typeof values.size === 'number') {
                count += values.size;
            }
        }
        return count;
    }

    _escapeHtml(str) {
        if (typeof str !== 'string') return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    _initIcons() {
        try {
            if (typeof lucide !== 'undefined' && lucide.createIcons) {
                lucide.createIcons({ nameAttr: 'data-lucide' });
            }
        } catch (e) {
            console.warn('FilterBarRenderer: Failed to initialize Lucide icons', e);
        }
    }
}
