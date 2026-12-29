import { describe, it, expect } from 'vitest';
import { Utils } from './utils.js';

describe('extractSummary', () => {
    it('returns empty string for null/undefined/non-string input', () => {
        expect(Utils.extractSummary(null)).toBe('');
        expect(Utils.extractSummary(undefined)).toBe('');
        expect(Utils.extractSummary(123)).toBe('');
        expect(Utils.extractSummary('')).toBe('');
        expect(Utils.extractSummary(false)).toBe('');
    });

    it('returns empty string when no "## Overview" section exists', () => {
        expect(Utils.extractSummary('# Changelog\nSome text here')).toBe('');
        expect(Utils.extractSummary('## Features\nSome features')).toBe('');
        expect(Utils.extractSummary('Just plain text')).toBe('');
    });

    it('extracts first paragraph after "## Overview" heading', () => {
        const changelog = '## Overview\n\nThis is a great ROM hack with new features.';
        expect(Utils.extractSummary(changelog)).toBe('This is a great ROM hack with new features.');
    });

    it('stops at next ## heading', () => {
        const changelog = '## Overview\n\nFirst paragraph here.\n\n## Features\n\nFeature list.';
        expect(Utils.extractSummary(changelog)).toBe('First paragraph here.');
    });

    it('handles Overview heading case-insensitively', () => {
        const changelog = '## overview\n\nLowercase heading content.';
        expect(Utils.extractSummary(changelog)).toBe('Lowercase heading content.');
    });

    it('strips HTML tags', () => {
        const changelog = '## Overview\n\nText with <b>bold</b> and <a href="url">link</a> tags.';
        expect(Utils.extractSummary(changelog)).toBe('Text with bold and link tags.');
    });

    it('strips markdown bold/italic markers', () => {
        const changelog = '## Overview\n\n**Bold** and *italic* and ***both*** text.';
        expect(Utils.extractSummary(changelog)).toBe('Bold and italic and both text.');
    });

    it('strips backticks', () => {
        const changelog = '## Overview\n\nUse `code` and ``double`` backticks.';
        expect(Utils.extractSummary(changelog)).toBe('Use code and double backticks.');
    });

    it('strips markdown links preserving text', () => {
        const changelog = '## Overview\n\nCheck [this link](https://example.com) out.';
        expect(Utils.extractSummary(changelog)).toBe('Check this link out.');
    });

    it('strips markdown images preserving alt text', () => {
        const changelog = '## Overview\n\nSee ![screenshot](img.png) here.';
        expect(Utils.extractSummary(changelog)).toBe('See screenshot here.');
    });

    it('truncates to 120 characters with ellipsis', () => {
        const longText = 'A'.repeat(150);
        const changelog = `## Overview\n\n${longText}`;
        const result = Utils.extractSummary(changelog);
        expect(result.length).toBe(121); // 120 chars + 1 ellipsis char
        expect(result).toBe('A'.repeat(120) + '…');
    });

    it('does not truncate text at exactly 120 characters', () => {
        const exactText = 'B'.repeat(120);
        const changelog = `## Overview\n\n${exactText}`;
        expect(Utils.extractSummary(changelog)).toBe(exactText);
    });

    it('does not truncate text under 120 characters', () => {
        const shortText = 'C'.repeat(50);
        const changelog = `## Overview\n\n${shortText}`;
        expect(Utils.extractSummary(changelog)).toBe(shortText);
    });

    it('returns empty string when Overview section has no content', () => {
        expect(Utils.extractSummary('## Overview\n\n## Features')).toBe('');
        expect(Utils.extractSummary('## Overview\n\n   \n\n## Next')).toBe('');
    });

    it('collapses whitespace and newlines within a paragraph', () => {
        const changelog = '## Overview\n\nText with   multiple   spaces\nand newlines.';
        expect(Utils.extractSummary(changelog)).toBe('Text with multiple spaces and newlines.');
    });

    it('handles Overview section at end of document', () => {
        const changelog = '## Features\n\nSome features.\n\n## Overview\n\nThe summary at the end.';
        expect(Utils.extractSummary(changelog)).toBe('The summary at the end.');
    });

    it('strips underscore-style markdown emphasis', () => {
        const changelog = '## Overview\n\n__Bold__ and _italic_ text.';
        expect(Utils.extractSummary(changelog)).toBe('Bold and italic text.');
    });
});
