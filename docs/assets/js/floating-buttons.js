// Floating Buttons Management
(function() {
    'use strict';
    
    // The desktop detail panel is modeless; the compact panel covers the
    // entire page. Keep the existing pointer collapse and floating controls.
    function createDetailFocusManager(panel, filterBtn, closeBtn, backToTopBtn) {
        if (!panel || !filterBtn || !closeBtn) return null;
        const compact = window.matchMedia('(max-width: 768px)');
        const heading = panel.querySelector('#detailTitle');
        const content = panel.querySelector('.detail-content');
        if (!content) return null;
        let opener = null;
        let keyboardOpen = false;
        let pendingKeyboardOpen = false;
        let restoreRequested = null;
        let tabOutPending = false;
        let background = [];

        const cardControl = card => card?.matches('[role="button"]') ? card : card?.querySelector('.hack-card-title');
        const visibleControl = el => el && el.isConnected && !el.disabled &&
            !el.closest('[inert]') && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
        const inside = el => panel.contains(el) || el === closeBtn;

        function rememberOpener(event) {
            const card = event.target.closest('.hack-card');
            if (!card) {
                // An outside pointer collapse must not scroll back to the opener.
                if (event.detail > 0 && panel.classList.contains('open') && !inside(event.target)) restoreRequested = false;
                return;
            }
            if (event.target.closest('.badge')) return;
            const control = cardControl(card);
            const group = card.closest('[data-section-key]');
            opener = { control, id: card.dataset.hackId, section: group?.dataset.sectionKey };
            pendingKeyboardOpen = event.detail === 0 &&
                (control === document.activeElement || event.target === control);
            keyboardOpen = pendingKeyboardOpen;
        }

        function restoreOpener() {
            let target = opener?.control;
            if (!visibleControl(target)) {
                const replacement = [...document.querySelectorAll('#curatedSections .hack-card, #hackGrid .hack-card')]
                    .filter(card => card.dataset.hackId === opener?.id)
                    .map(card => ({control:cardControl(card), section:card.closest('[data-section-key]')?.dataset.sectionKey}))
                    .filter(candidate => visibleControl(candidate.control));
                target = replacement.find(candidate => candidate.section === opener?.section)?.control ||
                    replacement[0]?.control || document.getElementById('sortSelect');
            }
            if (!visibleControl(target)) return;
            const rect = target.getBoundingClientRect();
            const onScreen = rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth;
            target.focus({preventScroll:onScreen});
        }

        function setCompactBackground(active) {
            if (active && background.length === 0) {
                background = [document.getElementById('navSidebar'), document.querySelector('.app-container'), backToTopBtn]
                    .filter(el => el && !el.inert);
                background.forEach(el => { el.inert = true; });
            } else if (!active) {
                background.forEach(el => { el.inert = false; });
                background = [];
            }
        }

        function sync(open, restored = false) {
            const active = document.activeElement;
            if (open) {
                content.inert = false;
                panel.removeAttribute('aria-hidden');
                closeBtn.inert = false;
                filterBtn.inert = true;
                setCompactBackground(compact.matches);
                if (compact.matches) panel.setAttribute('aria-modal', 'true');
                else panel.removeAttribute('aria-modal');
                if (pendingKeyboardOpen || (compact.matches && !inside(active)) ||
                    (restored && keyboardOpen && active === document.body)) {
                    if (pendingKeyboardOpen) panel.scrollTop = 0;
                    heading?.focus({preventScroll:true});
                }
                pendingKeyboardOpen = false;
                restoreRequested = null;
            } else {
                const restore = restoreRequested === true || (restoreRequested === null && inside(active));
                setCompactBackground(false);
                filterBtn.inert = false;
                if (restore) restoreOpener();
                content.inert = true;
                panel.setAttribute('aria-hidden', 'true');
                panel.removeAttribute('aria-modal');
                closeBtn.inert = true;
                opener = null;
                pendingKeyboardOpen = false;
                keyboardOpen = false;
                restoreRequested = null;
            }
        }

        document.addEventListener('click', rememberOpener, true);
        document.addEventListener('focusin', event => {
            if (!tabOutPending) return;
            tabOutPending = false;
            // Modeless keyboard navigation can leave the panel just like an
            // outside pointer click; keep the newly focused background control.
            if (!compact.matches && panel.classList.contains('open') && !inside(event.target)) {
                window.app?.uiManager?.collapseDetailPanel();
            }
        });
        document.addEventListener('keydown', event => {
            if (!panel.classList.contains('open') || event.defaultPrevented || event.isComposing) return;
            if (event.key === 'Escape' && !window.mobileFilterSheet?.isOpen &&
                (compact.matches || inside(event.target) || event.target === document.body || event.target === opener?.control)) {
                const imageModal = document.getElementById('imageModal');
                if (imageModal && getComputedStyle(imageModal).display !== 'none') return;
                event.preventDefault();
                closeBtn.click();
            } else if (event.key === 'Tab' && !compact.matches && inside(event.target)) {
                tabOutPending = true;
                // Native Tab focus changes during this key event; do not let a
                // later pointer or unrelated focus change consume the intent.
                setTimeout(() => { tabOutPending = false; }, 0);
            } else if (event.key === 'Tab' && compact.matches) {
                const controls = [...panel.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')]
                    .filter(el => el.tabIndex >= 0 && visibleControl(el));
                if (closeBtn.classList.contains('visible') && visibleControl(closeBtn)) controls.push(closeBtn);
                const first = controls[0], last = controls.at(-1);
                if (!first) return;
                if (!controls.includes(event.target) || (event.shiftKey && event.target === first) ||
                    (!event.shiftKey && event.target === last)) {
                    event.preventDefault();
                    (event.shiftKey ? last : first).focus();
                }
            }
        });
        compact.addEventListener('change', () => {
            if (panel.classList.contains('open')) sync(true);
        });
        window.addEventListener('pageshow', event => {
            if (event.persisted) sync(panel.classList.contains('open'), true);
        });

        // Initialize on the live markup. If this script fails to load, retain
        // the original pointer behavior instead of shipping permanently inert content.
        sync(panel.classList.contains('open'));
        return {sync, requestClose(event) { restoreRequested = event.detail === 0; }};
    }

    function initFloatingButtons() {
        const filterBtn = document.getElementById('floatingFilterBtn');
        const closeBtn = document.getElementById('floatingCloseBtn');
        const backToTopBtn = document.getElementById('backToTop');
        const detailPanel = document.getElementById('detailPanel');
        const detailFocus = createDetailFocusManager(detailPanel, filterBtn, closeBtn, backToTopBtn);
        
        // Filter button functionality
        if (filterBtn) {
            let clickCount = 0;
            let clickTimer = null;
            
            filterBtn.addEventListener('click', () => {
                clickCount++;
                
                if (clickCount === 1) {
                    clickTimer = setTimeout(() => {
                        // Mobile: show filter sheet, Desktop: toggle sidebar
                        if (window.innerWidth <= 768) {
                            if (window.mobileFilterSheet) {
                                window.mobileFilterSheet.toggle();
                            }
                        } else {
                            document.getElementById('sidebarToggle')?.click();
                        }
                        clickCount = 0;
                    }, 300);
                } else if (clickCount === 2) {
                    // Double click: clear all filters
                    clearTimeout(clickTimer);
                    if (window.app && typeof window.app.clearAllFilters === 'function') {
                        window.app.clearAllFilters();
                    }
                    clickCount = 0;
                }
            });
            
            // Show filter button on library page
            if (window.location.pathname.includes('/library/')) {
                filterBtn.classList.add('visible');
            }
        }
        
        // Close button functionality
        if (closeBtn) {
            closeBtn.addEventListener('click', (event) => {
                detailFocus?.requestClose(event);
                // Close detail panel
                const panel = document.getElementById('detailPanel');
                const overlay = document.getElementById('detailOverlay');
                if (panel) {
                    panel.classList.remove('open', 'collapsed');
                }
                if (overlay) {
                    overlay.classList.remove('active');
                }
                closeBtn.style.display = 'none';
            });
        }
        
        // Back to top functionality (enhanced from existing)
        if (backToTopBtn) {
            let scrollTimeout;
            const handleScroll = () => {
                clearTimeout(scrollTimeout);
                scrollTimeout = setTimeout(() => {
                    if (window.scrollY > 200) {
                        backToTopBtn.classList.add('visible');
                    } else {
                        backToTopBtn.classList.remove('visible');
                    }
                }, 50);
            };
            
            window.addEventListener('scroll', handleScroll, { passive: true });
            
            backToTopBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                });
            });
        }
        
        // Replace filter button with close button when detail panel opens
        let swapTimer;
        const observer = new MutationObserver(() => {
            if (!detailPanel || !closeBtn || !filterBtn) return;
            // Read the final class state once, even when the same action changes
            // multiple classes. Do not consume a close-focus intent twice.
            const open = detailPanel.classList.contains('open');
            document.documentElement.classList.toggle('detail-panel-open', open);
            document.body.classList.toggle('detail-panel-open', open);
            clearTimeout(swapTimer);
            if (open) {
                filterBtn.classList.remove('visible');
                closeBtn.style.display = 'flex';
                swapTimer = setTimeout(() => closeBtn.classList.add('visible'), 150);
            } else {
                closeBtn.classList.remove('visible');
                swapTimer = setTimeout(() => {
                    closeBtn.style.display = 'none';
                    filterBtn.classList.add('visible');
                }, 150);
            }
            detailFocus?.sync(open);
        });

        if (detailPanel) {
            observer.observe(detailPanel, { attributes: true, attributeFilter: ['class'] });
        }

        // Initialize icons
        const initIcon = () => {
            if (typeof lucide !== 'undefined') {
                lucide.createIcons();
            } else {
                setTimeout(initIcon, 100);
            }
        };
        initIcon();
    }
    
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initFloatingButtons);
    } else {
        initFloatingButtons();
    }
})();