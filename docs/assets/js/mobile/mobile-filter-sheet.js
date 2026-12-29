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
        this.sheet.inert = true;
        this.sheet.innerHTML = `
            <div class="mobile-filter-header">
                <h3>Filters</h3>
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
        this.content = this.sheet.querySelector('.mobile-filter-content');
        this.content.replaceChildren(...this.sidebarContent.childNodes);
        this.content.scrollTop = 0;
        this.sheet.inert = false;
        this.backdrop.classList.add('open');
        this.sheet.classList.add('open');
        document.body.classList.add('mobile-filters-open');
        this.isOpen = true;
    }
    
    close() {
        if (!this.isOpen) return;
        
        this.backdrop.classList.remove('open');
        this.sheet.classList.remove('open');
        this.sheet.inert = true;
        this.sidebarContent.replaceChildren(...this.content.childNodes);
        document.body.classList.remove('mobile-filters-open');
        this.isOpen = false;
    }
    
    toggle() {
        this.isOpen ? this.close() : this.open();
    }
}

// Export for use in other modules
window.MobileFilterSheet = MobileFilterSheet;