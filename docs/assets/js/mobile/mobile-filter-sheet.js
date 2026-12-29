// Mobile Filter Sheet Component
class MobileFilterSheet {
    constructor() {
        this.sheet = null;
        this.backdrop = null;
        this.isOpen = false;
        this.init();
    }
    
    init() {
        this.createSheet();
        this.bindEvents();
    }
    
    createSheet() {
        // Create backdrop
        this.backdrop = document.createElement('div');
        this.backdrop.className = 'mobile-filter-backdrop';
        
        // Create sheet
        this.sheet = document.createElement('div');
        this.sheet.className = 'mobile-filter-sheet';
        this.sheet.setAttribute('role', 'dialog');
        this.sheet.setAttribute('aria-modal', 'true');
        this.sheet.setAttribute('aria-labelledby', 'mobileFiltersTitle');
        this.sheet.inert = true;
        this.sheet.setAttribute('aria-hidden', 'true');
        this.sheet.innerHTML = `
            <div class="mobile-filter-header">
                <h3 id="mobileFiltersTitle">Filters</h3>
                <button class="mobile-filter-close" aria-label="Close filters">
                    <i data-lucide="x" width="20" height="20"></i>
                </button>
            </div>
            <div class="mobile-filter-content"></div>
        `;
        
        document.body.appendChild(this.backdrop);
        document.body.appendChild(this.sheet);
        
        // Initialize icons
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }
    
    bindEvents() {
        const closeBtn = this.sheet.querySelector('.mobile-filter-close');
        closeBtn.addEventListener('click', () => this.close());
        document.addEventListener('keydown', event => {
            if (!this.isOpen) return;
            if (event.key === 'Escape') {
                event.preventDefault();
                this.close();
            } else if (event.key === 'Tab') {
                const controls = [...this.sheet.querySelectorAll('button, input, [tabindex]')]
                    .filter(el => el.tabIndex >= 0 && !el.disabled && !el.closest('[inert]') && el.getClientRects().length);
                const last = controls.at(-1);
                if (!controls.includes(event.target)) {
                    event.preventDefault();
                    (event.shiftKey ? last : closeBtn).focus();
                } else if (event.shiftKey && event.target === closeBtn) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && event.target === last) {
                    event.preventDefault();
                    closeBtn.focus();
                }
            }
        });
        this.backdrop.addEventListener('click', () => this.close());
        window.matchMedia('(max-width: 768px)').addEventListener('change', event => {
            if (!event.matches) this.close();
        });
    }
    
    open() {
        if (this.isOpen) return;
        
        // Move the live controls so IDs, labels, input listeners and values stay intact.
        this.sidebarContent = document.querySelector('.sidebar .sidebar-content');
        if (!this.sidebarContent) return;
        this.trigger = document.getElementById('floatingFilterBtn');
        this.scrollPosition = { top: window.scrollY, left: window.scrollX, behavior: 'instant' };
        this.content = this.sheet.querySelector('.mobile-filter-content');
        this.content.replaceChildren(...this.sidebarContent.childNodes);
        this.content.scrollTop = 0;
        this.sheet.inert = false;
        this.sheet.removeAttribute('aria-hidden');
        this.backdrop.classList.add('open');
        this.sheet.classList.add('open');
        document.documentElement.classList.add('mobile-filters-open');
        document.body.classList.add('mobile-filters-open');
        this.sheet.querySelector('.mobile-filter-close').focus({ preventScroll: true });

        // Restore only the siblings this dialog made inert.
        this.background = [...document.body.children].filter(el =>
            el !== this.sheet && el !== this.backdrop && !el.matches('script, style, [inert]'));
        this.background.forEach(el => { el.inert = true; });
        this.isOpen = true;
    }
    
    close() {
        if (!this.isOpen) return;
        
        this.backdrop.classList.remove('open');
        this.sheet.classList.remove('open');
        this.sheet.inert = true;
        this.sidebarContent.replaceChildren(...this.content.childNodes);
        this.background.forEach(el => { el.inert = false; });
        this.background = [];
        document.documentElement.classList.remove('mobile-filters-open');
        document.body.classList.remove('mobile-filters-open');
        this.trigger?.focus({ preventScroll: true });
        this.sheet.setAttribute('aria-hidden', 'true');
        window.scrollTo(this.scrollPosition);
        this.isOpen = false;
    }
    
    toggle() {
        this.isOpen ? this.close() : this.open();
    }
}

// Export for use in other modules
window.MobileFilterSheet = MobileFilterSheet;