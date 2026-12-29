// Sort management for ROM library hack grid
export class SortManager {
    constructor() {
        this.currentSort = 'recent';
        this.sortOptions = [
            { key: 'recent', label: 'Recently Updated' },
            { key: 'top-rated', label: 'Top Rated' },
            { key: 'title-az', label: 'Title A-Z' },
            { key: 'title-za', label: 'Title Z-A' },
            { key: 'system', label: 'System' }
        ];
        this.validKeys = new Set(this.sortOptions.map(o => o.key));
    }

    sort(hacks, sortKey) {
        if (!Array.isArray(hacks)) return [];

        const key = this.validKeys.has(sortKey) ? sortKey : this.currentSort;
        const sorted = [...hacks];

        switch (key) {
            case 'recent':
                sorted.sort((a, b) => {
                    const dateA = this._parseDate(a?.meta?.released);
                    const dateB = this._parseDate(b?.meta?.released);
                    if (dateA === null && dateB === null) return 0;
                    if (dateA === null) return 1;
                    if (dateB === null) return -1;
                    return dateB - dateA;
                });
                break;

            case 'top-rated':
                sorted.sort((a, b) => {
                    const ratingA = this._parseRating(a?.meta?.rating);
                    const ratingB = this._parseRating(b?.meta?.rating);
                    if (ratingA === null && ratingB === null) return 0;
                    if (ratingA === null) return 1;
                    if (ratingB === null) return -1;
                    return ratingB - ratingA;
                });
                break;

            case 'title-az':
                sorted.sort((a, b) => {
                    const titleA = a?.title || '';
                    const titleB = b?.title || '';
                    return titleA.localeCompare(titleB);
                });
                break;

            case 'title-za':
                sorted.sort((a, b) => {
                    const titleA = a?.title || '';
                    const titleB = b?.title || '';
                    return titleB.localeCompare(titleA);
                });
                break;

            case 'system':
                sorted.sort((a, b) => {
                    const sysA = a?.meta?.system || '';
                    const sysB = b?.meta?.system || '';
                    return sysA.localeCompare(sysB);
                });
                break;
        }

        return sorted;
    }

    getSortOptions() {
        return [...this.sortOptions];
    }

    setSort(sortKey) {
        if (this.validKeys.has(sortKey)) {
            this.currentSort = sortKey;
        } else {
            console.warn(`Invalid sort key: "${sortKey}", keeping current sort: "${this.currentSort}"`);
        }
    }

    getCurrentSort() {
        return this.currentSort;
    }

    _parseDate(value) {
        if (value == null || value === '') return null;
        const timestamp = Date.parse(value);
        return isNaN(timestamp) ? null : timestamp;
    }

    _parseRating(value) {
        if (value == null) return null;
        const num = Number(value);
        return isNaN(num) ? null : num;
    }
}
