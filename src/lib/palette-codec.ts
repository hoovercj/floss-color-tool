import { BRANDS } from '../data/brands';
import type { Thread } from '../models/thread';
import type { PaletteItem } from '../state/user-data';

export type ThreadLookup = (brandId: string, code: string) => Thread | undefined;

export interface ParsedPalette {
    items: PaletteItem[];
    /** Tokens that could not be matched to a thread, as typed. */
    unknown: string[];
    /** Each unrecognised token with the brand that was in effect for it. */
    unknownTokens: { token: string; brandId: string }[];
}

const aliasKey = (text: string): string => text.toLowerCase().replace(/[\s&_-]+/g, '');

const brandAliases = new Map<string, string>();
for (const brand of BRANDS) {
    for (const alias of [brand.id, brand.name, brand.shortName, ...(brand.aliases ?? [])]) {
        brandAliases.set(aliasKey(alias), brand.id);
    }
}

/** Resolves a brand name, short name, id or alias (e.g. "WDW") to a brand id. */
export const resolveBrand = (token: string): string | undefined => brandAliases.get(aliasKey(token.replace(/:$/, '')));

// Spaces in codes (e.g. Classic Colorworks "Almost Auburn") are written as "_" so a code stays one token.
const encodeCode = (code: string): string => code.replace(/ /g, '_');

// e.g. "310", "310x2", "310*2", "310(2)", "dmc:310*2"
const ITEM_PATTERN = /^(?:([a-z][\w-]*):)?([^\s*(:]+?)(?:[x*](\d+)|\((\d+)\))?$/i;

/**
 * Parses free text like "DMC 310 321x2, Anchor 403" or share-link encoded "dmc:310*2,321,anchor:403".
 * A brand name (or `brand:` prefix) applies to all following codes until another brand is given.
 */
export const parsePaletteText = (text: string, defaultBrandId: string, lookup: ThreadLookup): ParsedPalette => {
    let brandId = defaultBrandId;
    const quantities = new Map<string, number>();
    const unknownTokens: { token: string; brandId: string }[] = [];

    const tokens = text.split(/[\s,;]+/).filter(Boolean);
    for (let index = 0; index < tokens.length; index++) {
        const token = tokens[index];
        // Brand names can span several words ("Weeks Dye Works", "DMC Light Effects").
        const brandWords = [3, 2, 1].find(words => index + words <= tokens.length && resolveBrand(tokens.slice(index, index + words).join(' ')));
        if (brandWords) {
            brandId = resolveBrand(tokens.slice(index, index + brandWords).join(' '))!;
            index += brandWords - 1;
            continue;
        }

        const match = ITEM_PATTERN.exec(token);
        if (!match) {
            unknownTokens.push({ token, brandId });
            continue;
        }
        const [, brandPrefix, rawCode, suffixQty, parenQty] = match;
        const rawQty = suffixQty ?? parenQty;
        if (brandPrefix) {
            const prefixed = resolveBrand(brandPrefix);
            if (!prefixed) {
                unknownTokens.push({ token, brandId });
                continue;
            }
            brandId = prefixed;
        }

        const thread = lookupCode(lookup, brandId, rawCode);
        if (!thread) {
            unknownTokens.push({ token, brandId });
            continue;
        }
        const qty = rawQty ? Math.max(1, parseInt(rawQty, 10)) : 1;
        quantities.set(thread.key, (quantities.get(thread.key) ?? 0) + qty);
    }

    return { items: [...quantities].map(([key, qty]) => ({ key, qty })), unknown: unknownTokens.map(entry => entry.token), unknownTokens };
};

const lookupCode = (lookup: ThreadLookup, brandId: string, rawCode: string): Thread | undefined =>
    lookup(brandId, rawCode) ?? (rawCode.includes('_') ? lookup(brandId, rawCode.replace(/_/g, ' ')) : undefined);

/** Compact, human-readable encoding used in share links. */
export const encodePalette = (items: PaletteItem[]): string => {
    let currentBrand = '';
    return items.map(({ key, qty }) => {
        const index = key.indexOf(':');
        const brandId = key.slice(0, index);
        const code = key.slice(index + 1);
        const prefix = brandId !== currentBrand ? `${brandId}:` : '';
        currentBrand = brandId;
        return `${prefix}${encodeCode(code)}${qty > 1 ? `*${qty}` : ''}`;
    }).join(',');
};

/** Formats items as editable text, one line per brand, e.g. "DMC 310x2 321". */
export const formatPaletteText = (items: PaletteItem[]): string => {
    const lines = new Map<string, string[]>();
    for (const { key, qty } of items) {
        const index = key.indexOf(':');
        const brandId = key.slice(0, index);
        const code = key.slice(index + 1);
        const brandName = BRANDS.find(brand => brand.id === brandId)?.name ?? brandId;
        lines.set(brandName, [...(lines.get(brandName) ?? []), `${encodeCode(code)}${qty > 1 ? `x${qty}` : ''}`]);
    }
    return [...lines].map(([brand, codes]) => `${brand} ${codes.join(' ')}`).join('\n');
};
