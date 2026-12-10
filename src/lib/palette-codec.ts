import { BRANDS } from '../data/brands';
import type { Thread } from '../models/thread';
import type { PaletteItem } from '../state/user-data';

export type ThreadLookup = (brandId: string, code: string) => Thread | undefined;

export interface ParsedPalette {
    items: PaletteItem[];
    /** Tokens that could not be matched to a thread, as typed. */
    unknown: string[];
}

const brandAliases = new Map<string, string>();
for (const brand of BRANDS) {
    for (const alias of [brand.id, brand.name, brand.shortName]) {
        brandAliases.set(alias.toLowerCase().replace(/\s+/g, ''), brand.id);
        brandAliases.set(alias.toLowerCase().replace(/\s+/g, '-'), brand.id);
    }
}

const resolveBrand = (token: string): string | undefined => brandAliases.get(token.toLowerCase());

// e.g. "310", "310x2", "310*2", "310(2)", "dmc:310*2"
const ITEM_PATTERN = /^(?:([a-z][\w-]*):)?([^\s*(:]+?)(?:[x*](\d+)|\((\d+)\))?$/i;

/**
 * Parses free text like "DMC 310 321x2, Anchor 403" or share-link encoded "dmc:310*2,321,anchor:403".
 * A brand name (or `brand:` prefix) applies to all following codes until another brand is given.
 */
export const parsePaletteText = (text: string, defaultBrandId: string, lookup: ThreadLookup): ParsedPalette => {
    let brandId = defaultBrandId;
    const quantities = new Map<string, number>();
    const unknown: string[] = [];

    for (const token of text.split(/[\s,;]+/).filter(Boolean)) {
        const brandSwitch = resolveBrand(token.replace(/:$/, ''));
        if (brandSwitch) {
            brandId = brandSwitch;
            continue;
        }

        const match = ITEM_PATTERN.exec(token);
        if (!match) {
            unknown.push(token);
            continue;
        }
        const [, brandPrefix, rawCode, suffixQty, parenQty] = match;
        const rawQty = suffixQty ?? parenQty;
        if (brandPrefix) {
            const prefixed = resolveBrand(brandPrefix);
            if (!prefixed) {
                unknown.push(token);
                continue;
            }
            brandId = prefixed;
        }

        const thread = lookupCode(lookup, brandId, rawCode);
        if (!thread) {
            unknown.push(token);
            continue;
        }
        const qty = rawQty ? Math.max(1, parseInt(rawQty, 10)) : 1;
        quantities.set(thread.key, (quantities.get(thread.key) ?? 0) + qty);
    }

    return { items: [...quantities].map(([key, qty]) => ({ key, qty })), unknown };
};

const lookupCode = (lookup: ThreadLookup, brandId: string, rawCode: string): Thread | undefined => {
    const code = rawCode.toUpperCase();
    return lookup(brandId, code)
        // Accept "01" for "1" and vice versa.
        ?? lookup(brandId, code.replace(/^0+(?=\d)/, ''))
        ?? (/^\d$/.test(code) ? lookup(brandId, '0' + code) : undefined);
};

/** Compact, human-readable encoding used in share links. */
export const encodePalette = (items: PaletteItem[]): string => {
    let currentBrand = '';
    return items.map(({ key, qty }) => {
        const index = key.indexOf(':');
        const brandId = key.slice(0, index);
        const code = key.slice(index + 1);
        const prefix = brandId !== currentBrand ? `${brandId}:` : '';
        currentBrand = brandId;
        return `${prefix}${code}${qty > 1 ? `*${qty}` : ''}`;
    }).join(',');
};

/** Formats items as editable text, one line per brand, e.g. "DMC 310x2 321". */
export const formatPaletteText = (items: PaletteItem[]): string => {
    const lines = new Map<string, string[]>();
    for (const { key, qty } of items) {
        const index = key.indexOf(':');
        const brandId = key.slice(0, index);
        const code = key.slice(index + 1);
        const brandName = BRANDS.find(brand => brand.id === brandId)?.name.replace(/\s+/g, '') ?? brandId;
        lines.set(brandName, [...(lines.get(brandName) ?? []), `${code}${qty > 1 ? `x${qty}` : ''}`]);
    }
    return [...lines].map(([brand, codes]) => `${brand} ${codes.join(' ')}`).join('\n');
};
