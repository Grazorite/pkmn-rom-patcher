// Utility functions
export const Utils = {
    // CRC32 calculation
    crc32(data) {
        const table = new Uint32Array(256);
        for (let i = 0; i < 256; i++) {
            let c = i;
            for (let j = 0; j < 8; j++) {
                c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            }
            table[i] = c;
        }
        let crc = 0xFFFFFFFF;
        for (let i = 0; i < data.length; i++) {
            crc = table[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
        }
        return ((crc ^ 0xFFFFFFFF) >>> 0).toString(16).toUpperCase().padStart(8, '0');
    },

    // Theme management
    initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        const isDark = savedTheme === 'dark';
        
        // Ensure both body and documentElement have the class
        if (isDark) {
            document.documentElement.classList.add('dark-mode');
            document.body.classList.add('dark-mode');
        } else {
            document.documentElement.classList.remove('dark-mode');
            document.body.classList.remove('dark-mode');
        }
        
        this.updateThemeIcon(isDark);
    },

    toggleTheme() {
        document.documentElement.classList.toggle('dark-mode');
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
        this.updateThemeIcon(isDark);
        return isDark;
    },
    
    updateThemeIcon(isDark) {
        // Update expanded theme toggle
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            const icon = themeToggle.querySelector('i');
            const text = themeToggle.querySelector('span');
            
            if (icon) {
                icon.setAttribute('data-lucide', isDark ? 'moon' : 'sun');
            }
            if (text) {
                text.textContent = isDark ? 'Dark Mode' : 'Light Mode';
            }
        }
        
        // Update collapsed theme toggle
        const themeCollapsed = document.getElementById('themeToggleCollapsed');
        if (themeCollapsed) {
            const icon = themeCollapsed.querySelector('i');
            if (icon) {
                icon.setAttribute('data-lucide', isDark ? 'moon' : 'sun');
            }
        }
        
        // Re-initialize icons
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    },

    // DOM helpers
    createElement(tag, className, content) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (content) element.innerHTML = content;
        return element;
    },

    // Debounce function
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },
    
    // requestIdleCallback with a setTimeout fallback for engines without it
    // (Safari and WKWebView). Checked on every call, so a late polyfill still wins.
    // The fallback passes a minimal IdleDeadline with a 50 ms budget.
    runWhenIdle(callback, options) {
        if (typeof window.requestIdleCallback === 'function') {
            return window.requestIdleCallback(callback, options);
        }
        return setTimeout(() => {
            const start = Date.now();
            callback({
                didTimeout: false,
                timeRemaining: () => Math.max(0, 50 - (Date.now() - start))
            });
        }, 1);
    },

    // Format file size
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    },

    // Extract summary text from changelog markdown
    // Finds "## Overview" heading, takes first paragraph, strips markdown/HTML, truncates to 120 chars
    extractSummary(changelog) {
        try {
            if (!changelog || typeof changelog !== 'string') return '';

            // Find "## Overview" heading (case-insensitive)
            const overviewMatch = changelog.match(/^##\s+Overview\s*$/im);
            if (!overviewMatch) return '';

            // Extract text after the heading until next ## or end
            const afterHeading = changelog.slice(overviewMatch.index + overviewMatch[0].length);
            const nextHeadingMatch = afterHeading.match(/^##\s/m);
            const sectionText = nextHeadingMatch
                ? afterHeading.slice(0, nextHeadingMatch.index)
                : afterHeading;

            // Get first non-empty paragraph
            const paragraphs = sectionText.split(/\n\s*\n/);
            let firstParagraph = '';
            for (const p of paragraphs) {
                const trimmed = p.trim();
                if (trimmed) {
                    firstParagraph = trimmed;
                    break;
                }
            }

            if (!firstParagraph) return '';

            // Strip HTML tags
            let text = firstParagraph.replace(/<[^>]*>/g, '');
            // Strip markdown headings
            text = text.replace(/^#{1,6}\s+/gm, '');
            // Strip bold/italic markers
            text = text.replace(/(\*{1,3}|_{1,3})/g, '');
            // Strip inline code backticks
            text = text.replace(/`+/g, '');
            // Strip markdown images ![alt](url) — must run before link stripping
            text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
            // Strip markdown links [text](url) → text
            text = text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
            // Collapse whitespace and newlines
            text = text.replace(/\s+/g, ' ').trim();

            if (!text) return '';

            // Truncate to 120 characters with ellipsis
            if (text.length > 120) {
                return text.slice(0, 120) + '…';
            }

            return text;
        } catch {
            return '';
        }
    }
};