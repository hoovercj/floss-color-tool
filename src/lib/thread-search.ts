import { familyDistance, findColorFamily, inColorFamily, type ColorFamily } from './color-families';
import { hexToLab, isValidHex } from './color';
import { findNearest } from './matching';
import { resolveBrand } from './palette-codec';
import type { Thread } from '../models/thread';

export interface ThreadSearchResult {
    results: Thread[];
    /** Number of matches before the result limit was applied. */
    total: number;
    /** The color family the query named, if any (e.g. "yellow"). */
    colorFamily?: ColorFamily;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Longest run of leading tokens that names a brand ("Weeks Dye Works yellow" → weeks-dye-works). */
const takeBrandPrefix = (tokens: string[]): { brandId?: string; rest: string[] } => {
    for (const length of [3, 2, 1]) {
        if (tokens.length >= length) {
            const brandId = resolveBrand(tokens.slice(0, length).join(' '));
            if (brandId) {
                return { brandId, rest: tokens.slice(length) };
            }
        }
    }
    return { rest: tokens };
};

/** Finds a color family named by any run of tokens (longest first), returning the remaining tokens. */
const takeColorFamily = (tokens: string[]): { colorFamily?: ColorFamily; rest: string[] } => {
    for (const length of [2, 1]) {
        for (let start = 0; start + length <= tokens.length; start++) {
            const colorFamily = findColorFamily(tokens.slice(start, start + length).join(' '));
            if (colorFamily) {
                return { colorFamily, rest: [...tokens.slice(0, start), ...tokens.slice(start + length)] };
            }
        }
    }
    return { rest: tokens };
};

/**
 * Search threads by number, name, color word or hex value:
 * - "321" → threads whose number is or starts with 321, in every brand
 * - "christmas red", "lemon" → names containing those words; color words also match by actual color
 * - "yellow", "anchor yellow" → every yellow thread (optionally in one brand), most typical first
 * - "#C8102E" → the closest threads to that color
 */
export const searchThreads = (query: string, candidates: readonly Thread[], limit = 60): ThreadSearchResult => {
    const tokens = query.toLowerCase().split(/[\s,]+/).filter(Boolean);
    if (tokens.length === 0) {
        return { results: [], total: 0 };
    }

    const { brandId, rest: afterBrand } = takeBrandPrefix(tokens);
    const pool = brandId ? candidates.filter(thread => thread.brandId === brandId) : candidates;
    if (afterBrand.length === 0) {
        return { results: pool.slice(0, limit), total: pool.length };
    }

    const hexText = afterBrand.join('');
    if (afterBrand.length === 1 && /^#?[0-9a-f]{6}$/.test(hexText) && isValidHex(hexText)) {
        const results = findNearest(hexToLab(hexText), pool, limit).map(match => match.thread);
        return { results, total: results.length };
    }

    const { colorFamily, rest: words } = takeColorFamily(afterBrand);
    const wordPatterns = words.map(word => new RegExp(`(^|[^a-z0-9])${escapeRegExp(word)}`, 'i'));
    const namedFamily = colorFamily ? afterBrand.filter(token => !words.includes(token)).join(' ') : '';
    const familyNamePattern = namedFamily ? new RegExp(`(^|[^a-z])${escapeRegExp(namedFamily)}`, 'i') : undefined;

    const scored: { thread: Thread; group: number; order: number }[] = [];
    pool.forEach((thread, index) => {
        // Codes made of words (Classic Colorworks "Almost Auburn") are searched like names.
        const searchable = /[a-z]{3}/i.test(thread.code) ? `${thread.name} ${thread.code}` : thread.name;
        if (!wordPatterns.every(pattern => pattern.test(searchable))) {
            // Plain number searches ("321", "45") match codes instead of names.
            const code = thread.code.toLowerCase();
            if (colorFamily || words.length !== 1 || !code.startsWith(words[0])) {
                return;
            }
            scored.push({ thread, group: code === words[0] ? 0 : 1, order: index });
            return;
        }
        if (colorFamily) {
            const namedIt = familyNamePattern?.test(searchable) ?? false;
            if (!namedIt && !inColorFamily(thread.lab, colorFamily)) {
                return;
            }
            // Most typical first; a thread actually named e.g. "Yellow" gets a small boost.
            scored.push({ thread, group: 2, order: familyDistance(thread.lab, colorFamily) - (namedIt ? 3 : 0) });
            return;
        }
        scored.push({ thread, group: 2, order: index });
    });

    scored.sort((a, b) => a.group - b.group || a.order - b.order);
    return { results: scored.slice(0, limit).map(entry => entry.thread), total: scored.length, colorFamily };
};
