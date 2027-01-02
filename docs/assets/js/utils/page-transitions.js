// Universal page transition system
(function() {
    'use strict';
    
    let loadingOverlay = null;
    let pendingShow = null;
    let preloadCache = new Set();
    
    function createLoadingOverlay() {
        if (loadingOverlay) return loadingOverlay;
        
        loadingOverlay = document.createElement('div');
        loadingOverlay.className = 'page-loading-overlay';
        loadingOverlay.innerHTML = '<div class="loading-spinner"></div>';
        document.body.appendChild(loadingOverlay);
        return loadingOverlay;
    }
    
    function showLoading() {
        const overlay = createLoadingOverlay();
        overlay.classList.remove('hidden');
        return overlay;
    }
    
    function hideLoading() {
        if (loadingOverlay) {
            loadingOverlay.classList.add('hidden');
            setTimeout(() => {
                if (loadingOverlay && loadingOverlay.parentNode) {
                    loadingOverlay.parentNode.removeChild(loadingOverlay);
                    loadingOverlay = null;
                }
            }, 300);
        }
    }
    
    function initPageTransitions() {
        // Transform the home content, leaving fixed controls anchored to the viewport.
        const container = document.querySelector('.app-container') || document.querySelector('body > .container') || document.body;
        container.classList.add('page-transition-container');
        
        // Initialize content reveal
        setTimeout(() => {
            container.classList.add('loaded');
            
            // Stagger sidebar and content loading
            const sidebar = document.querySelector('.nav-sidebar');
            if (sidebar) {
                sidebar.classList.add('loaded');
            }
            
            setTimeout(() => {
                const header = document.querySelector('.app-header');
                if (header) header.classList.add('loaded');
                
                setTimeout(() => {
                    const layout = document.querySelector('.app-layout');
                    if (layout) layout.classList.add('loaded');
                    
                    hideLoading();
                }, 100);
            }, 100);
        }, 50);
    }
    
    function preloadPage(url) {
        if (preloadCache.has(url)) return;
        preloadCache.add(url);
        
        // Preload critical resources for the target page
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = url;
        document.head.appendChild(link);
    }
    
    function sameOriginLinkURL(link) {
        const href = link?.getAttribute('href');
        if (href == null) return null;
        try {
            const url = new URL(href, document.baseURI);
            return ['http:', 'https:'].includes(url.protocol) && url.origin === window.location.origin ? url : null;
        } catch {
            return null;
        }
    }

    function isSameTabDocumentLink(link, url) {
        if (!url || link.hasAttribute('download')) return false;
        const target = (link.getAttribute('target') ||
            document.querySelector('base[target]')?.getAttribute('target') || '_self').toLowerCase();
        if (target !== '_self' && !(target === '_top' && window.top === window) &&
            !(target === '_parent' && window.parent === window)) return false;
        const current = new URL(window.location.href);
        // A same-document fragment (including an empty #) does not unload the page.
        return !(url.pathname === current.pathname && url.search === current.search && url.href.includes('#'));
    }

    function setupNavigationPreloading() {
        // Preload on hover
        document.addEventListener('mouseover', function(e) {
            const url = sameOriginLinkURL(e.target.closest?.('a[href]'));
            if (url) preloadPage(url.href);
        });

        // Show loading only for an unmodified primary action in this document.
        document.addEventListener('click', function(e) {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const link = e.target.closest?.('a[href]');
            if (!isSameTabDocumentLink(link, sameOriginLinkURL(link))) return;
            // A later click listener can still cancel navigation. Wait for
            // propagation to finish without taking over native anchor behavior.
            clearTimeout(pendingShow);
            pendingShow = setTimeout(() => {
                pendingShow = null;
                if (!e.defaultPrevented && link.isConnected &&
                    isSameTabDocumentLink(link, sameOriginLinkURL(link))) showLoading();
            }, 0);
        });

        // A history restore can revive the DOM with its departure spinner.
        // Cancel pending work on departure and clear stale feedback on restore.
        window.addEventListener('pagehide', () => {
            clearTimeout(pendingShow);
            pendingShow = null;
        });
        window.addEventListener('pageshow', event => {
            if (event.persisted && loadingOverlay) {
                loadingOverlay.remove();
                loadingOverlay = null;
            }
        });
    }
    
    // Global page transition utilities
    window.PageTransitions = {
        init: initPageTransitions,
        showLoading: showLoading,
        hideLoading: hideLoading,
        preloadPage: preloadPage
    };
    
    // Auto-initialize on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            initPageTransitions();
            setupNavigationPreloading();
        });
    } else {
        initPageTransitions();
        setupNavigationPreloading();
    }
})();