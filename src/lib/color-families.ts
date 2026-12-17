import { deltaE2000, hexToLab, type Lab } from './color';

interface Lch {
    L: number;
    C: number;
    /** Hue angle in degrees, 0–360. */
    h: number;
}

export const labToLch = ({ L, a, b }: Lab): Lch => {
    const h = (Math.atan2(b, a) * 180) / Math.PI;
    return { L, C: Math.hypot(a, b), h: h < 0 ? h + 360 : h };
};

const hueIn = (h: number, from: number, to: number) => (from <= to ? h >= from && h < to : h >= from || h < to);

export interface ColorFamily {
    id: string;
    /** Words that select this family in a search; the first is the display name. */
    names: string[];
    /** A typical color for the family; results are ordered by closeness to it. */
    prototype: Lab;
    matches: (lch: Lch) => boolean;
}

const family = (id: string, names: string[], prototypeHex: string, matches: (lch: Lch) => boolean): ColorFamily =>
    ({ id, names, prototype: hexToLab(prototypeHex), matches });

/**
 * Basic color families defined on CIELCh (lightness, chroma, hue), so searching "yellow" finds
 * yellow threads in every brand, even when the manufacturer's name doesn't say "yellow" (or there
 * is no name at all, as with Cosmo). Families overlap on purpose; this is for search, not classification.
 */
export const COLOR_FAMILIES: ColorFamily[] = [
    family('black', ['black', 'ebony', 'jet'], '1C1C1C', ({ L, C }) => L < 22 && C < 15),
    family('white', ['white', 'snow', 'blanc'], 'F8F8F6', ({ L, C }) => L >= 92 && C < 8),
    family('grey', ['grey', 'gray', 'silver', 'pewter', 'charcoal', 'ash', 'smoke', 'slate', 'steel'], '8C8C8C', ({ L, C }) => C < 9 && L >= 18 && L < 92),
    family('red', ['red', 'scarlet', 'crimson', 'cherry', 'burgundy', 'maroon', 'garnet', 'wine', 'cranberry', 'ruby', 'christmas red'], 'C0102A',
        ({ L, C, h }) => hueIn(h, 350, 45) && C >= 30 && L < 62),
    family('pink', ['pink', 'rose', 'blush', 'carnation', 'baby pink'], 'F3A7BC', ({ L, C, h }) => hueIn(h, 330, 40) && L >= 55 && C >= 12),
    family('fuchsia', ['fuchsia', 'magenta', 'cerise', 'raspberry', 'hot pink'], 'C2187A', ({ L, C, h }) => hueIn(h, 330, 10) && C >= 45 && L >= 30 && L < 65),
    family('coral', ['coral', 'salmon', 'melon'], 'F27A6B', ({ L, C, h }) => hueIn(h, 25, 55) && L >= 55 && L < 80 && C >= 30),
    family('peach', ['peach', 'apricot', 'flesh', 'nude'], 'F6C4A4', ({ L, C, h }) => hueIn(h, 40, 75) && L >= 72 && C >= 12 && C < 45),
    family('orange', ['orange', 'tangerine', 'pumpkin', 'marigold'], 'F07A1E', ({ L, C, h }) => hueIn(h, 45, 72) && C >= 40 && L >= 45),
    family('rust', ['rust', 'copper', 'terra cotta', 'terracotta', 'burnt orange'], 'A6482A', ({ L, C, h }) => hueIn(h, 35, 65) && C >= 30 && L >= 28 && L < 52),
    family('brown', ['brown', 'chocolate', 'coffee', 'mocha', 'chestnut', 'mahogany', 'cocoa', 'umber', 'sepia'], '6E4528',
        ({ L, C, h }) => hueIn(h, 20, 95) && L < 52 && C >= 8),
    family('beige', ['beige', 'tan', 'khaki', 'sand', 'camel', 'taupe', 'ecru', 'cream', 'ivory', 'wheat', 'oatmeal', 'linen', 'buff', 'off white'], 'D9C3A0',
        ({ L, C, h }) => hueIn(h, 45, 105) && L >= 55 && C >= 4 && C < 35),
    family('gold', ['gold', 'golden', 'mustard', 'ochre', 'amber', 'honey'], 'D4A21A', ({ L, C, h }) => hueIn(h, 70, 95) && L >= 50 && L < 82 && C >= 40),
    family('yellow', ['yellow', 'lemon', 'canary', 'butter', 'sunflower', 'daffodil', 'buttercup'], 'F5D62A', ({ L, C, h }) => hueIn(h, 75, 108) && L >= 62 && C >= 35),
    family('olive', ['olive', 'avocado'], '7D7A30', ({ L, C, h }) => hueIn(h, 92, 125) && L < 65 && C >= 15),
    family('lime', ['lime', 'chartreuse', 'parrot'], 'A6CE39', ({ L, C, h }) => hueIn(h, 105, 135) && L >= 62 && C >= 40),
    family('green', ['green', 'emerald', 'forest', 'kelly', 'jade', 'pistachio', 'hunter', 'fern', 'grass', 'leaf', 'moss', 'shamrock', 'christmas green'], '3C9A4E',
        ({ C, h }) => hueIn(h, 110, 195) && C >= 12),
    family('sage', ['sage', 'celadon', 'seafoam'], 'A3B59A', ({ L, C, h }) => hueIn(h, 105, 175) && L >= 50 && L < 85 && C >= 6 && C < 28),
    family('mint', ['mint', 'pastel green'], 'A8DFC0', ({ L, C, h }) => hueIn(h, 140, 195) && L >= 75 && C >= 10 && C < 45),
    family('teal', ['teal', 'turquoise', 'aqua', 'cyan', 'peacock', 'aquamarine', 'sea green'], '1E9C9C', ({ C, h }) => hueIn(h, 185, 235) && C >= 10),
    family('blue', ['blue', 'sky', 'azure', 'cobalt', 'royal', 'sapphire', 'cornflower', 'denim', 'delft', 'wedgewood', 'baby blue'], '3266B4',
        ({ C, h }) => hueIn(h, 225, 300) && C >= 10),
    family('navy', ['navy', 'midnight'], '1E2A5A', ({ L, C, h }) => hueIn(h, 230, 305) && L < 32 && C >= 8),
    family('purple', ['purple', 'violet', 'plum', 'grape', 'amethyst', 'eggplant', 'indigo', 'mulberry', 'aubergine'], '6E3D96',
        ({ L, C, h }) => hueIn(h, 295, 340) && C >= 10 && L < 70),
    family('lavender', ['lavender', 'lilac', 'wisteria', 'periwinkle', 'heather'], 'C1B2DE', ({ L, C, h }) => hueIn(h, 275, 340) && L >= 62 && C >= 6),
    family('mauve', ['mauve', 'dusty rose', 'antique rose', 'antique mauve', 'orchid'], 'B98AA0', ({ L, C, h }) => hueIn(h, 320, 15) && L >= 45 && L < 78 && C >= 8 && C < 35),
];

const familyByName = new Map<string, ColorFamily>();
for (const colorFamily of COLOR_FAMILIES) {
    for (const name of colorFamily.names) {
        familyByName.set(name, colorFamily);
    }
}

/** Finds a color family named by the given text, e.g. "yellow", "gray" or "dusty rose". */
export const findColorFamily = (text: string): ColorFamily | undefined => familyByName.get(text.trim().toLowerCase());

export const inColorFamily = (lab: Lab, colorFamily: ColorFamily): boolean => colorFamily.matches(labToLch(lab));

/** Lower is more typical of the family. */
export const familyDistance = (lab: Lab, colorFamily: ColorFamily): number => deltaE2000(lab, colorFamily.prototype);
