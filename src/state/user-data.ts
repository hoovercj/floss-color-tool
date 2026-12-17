import { createPersistentStore, useStore } from './storage';

export interface StashEntry {
    qty: number;
}

/** Keyed by thread key (`brand:code`). */
export type Stash = Record<string, StashEntry>;

export interface PaletteItem {
    key: string;
    qty: number;
}

export interface SavedPalette {
    id: string;
    name: string;
    items: PaletteItem[];
    updatedAt: number;
}

export type RegionId = 'us' | 'ca' | 'uk' | 'de';
/** Where suggested matches come from: every color, the stash (\"owned\") or favorites. */
export type MatchScope = 'all' | 'stash' | 'favorites';
export type ThemePreference = 'system' | 'light' | 'dark';

export interface Settings {
    region: RegionId;
    matchScope: MatchScope;
    theme: ThemePreference;
    /** Brand shown in the "Closest …" column; defaults per browsed brand when unset. */
    compareBrand?: string;
    /** Brand columns in the expanded row (besides "Similar …"); a computed default is used when unset. */
    detailBrands?: string[];
    /** Brands searched on the Compare page; defaults to DMC and Anchor when unset. */
    compareSearchBrands?: string[];
}

export const MAX_COMPARE = 8;

export const detectRegion = (language = typeof navigator !== 'undefined' ? navigator.language : 'en-US'): RegionId => {
    const [lang, country] = language.toLowerCase().split('-');
    if (country === 'ca') {
        return 'ca';
    }
    if (country === 'gb' || country === 'uk' || country === 'ie') {
        return 'uk';
    }
    if (country === 'us' || (!country && lang === 'en')) {
        return 'us';
    }
    if (['de', 'fr', 'it', 'es', 'nl', 'pl', 'sv', 'da', 'fi', 'nb', 'pt', 'cs', 'el', 'hu', 'ro', 'sk', 'sl', 'hr', 'bg', 'et', 'lv', 'lt'].includes(lang)) {
        return 'de';
    }
    return 'us';
};

export const stashStore = createPersistentStore<Stash>({ key: 'stash', version: 1, defaultValue: {} });
export const favoritesStore = createPersistentStore<string[]>({ key: 'favorites', version: 1, defaultValue: [] });
export const compareStore = createPersistentStore<string[]>({ key: 'compare', version: 1, defaultValue: [] });
export const palettesStore = createPersistentStore<SavedPalette[]>({ key: 'palettes', version: 1, defaultValue: [] });
export const settingsStore = createPersistentStore<Settings>({
    key: 'settings',
    version: 1,
    defaultValue: { region: detectRegion(), matchScope: 'all', theme: 'system' },
});

export const useStash = () => useStore(stashStore);
export const useFavorites = () => useStore(favoritesStore);
export const useCompare = () => useStore(compareStore);
export const usePalettes = () => useStore(palettesStore);
export const useSettings = () => useStore(settingsStore);

export const updateSettings = (patch: Partial<Settings>) => settingsStore.set(previous => ({ ...previous, ...patch }));

export const setStashQty = (key: string, qty: number) => stashStore.set(previous => {
    const next = { ...previous };
    if (qty > 0) {
        next[key] = { qty };
    } else {
        delete next[key];
    }
    return next;
});

export const toggleStash = (key: string) => setStashQty(key, stashStore.get()[key] ? 0 : 1);

export const addToStash = (entries: PaletteItem[]) => stashStore.set(previous => {
    const next = { ...previous };
    for (const { key, qty } of entries) {
        next[key] = { qty: (next[key]?.qty ?? 0) + Math.max(1, qty) };
    }
    return next;
});

export const toggleFavorite = (key: string) => favoritesStore.set(previous =>
    previous.includes(key) ? previous.filter(k => k !== key) : [...previous, key]);

export const toggleCompare = (key: string) => compareStore.set(previous => {
    if (previous.includes(key)) {
        return previous.filter(k => k !== key);
    }
    // Drop the oldest entry once the tray is full.
    return [...previous, key].slice(-MAX_COMPARE);
});

export const setCompare = (keys: string[]) => compareStore.set(keys.slice(0, MAX_COMPARE));

export const savePalette = (palette: Omit<SavedPalette, 'id' | 'updatedAt'> & { id?: string }): SavedPalette => {
    const saved: SavedPalette = {
        ...palette,
        id: palette.id ?? (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now())),
        updatedAt: Date.now(),
    };
    palettesStore.set(previous => [saved, ...previous.filter(p => p.id !== saved.id)]);
    return saved;
};

export const deletePalette = (id: string) => palettesStore.set(previous => previous.filter(p => p.id !== id));

// ---- Backup / restore ----

const EXPORT_FORMAT = 'floss-color-tool-backup';

export interface UserDataBackup {
    format: typeof EXPORT_FORMAT;
    version: 1;
    exportedAt: string;
    stash: Stash;
    favorites: string[];
    palettes: SavedPalette[];
}

export const exportUserData = (): UserDataBackup => ({
    format: EXPORT_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    stash: stashStore.get(),
    favorites: favoritesStore.get(),
    palettes: palettesStore.get(),
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isPositiveInteger = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value > 0;

const sanitizeStash = (value: unknown): Stash => {
    const stash: Stash = {};
    if (isRecord(value)) {
        for (const [key, entry] of Object.entries(value)) {
            if (key.includes(':') && isRecord(entry) && isPositiveInteger(entry.qty)) {
                stash[key] = { qty: entry.qty };
            }
        }
    }
    return stash;
};

const sanitizePalettes = (value: unknown): SavedPalette[] => (Array.isArray(value) ? value : []).flatMap(palette => {
    if (!isRecord(palette) || typeof palette.id !== 'string' || !Array.isArray(palette.items)) {
        return [];
    }
    const items = palette.items.filter((item): item is PaletteItem =>
        isRecord(item) && typeof item.key === 'string' && item.key.includes(':') && isPositiveInteger(item.qty));
    return [{
        id: palette.id,
        name: typeof palette.name === 'string' ? palette.name : 'Untitled palette',
        items,
        updatedAt: typeof palette.updatedAt === 'number' ? palette.updatedAt : 0,
    }];
});

/**
 * Restores a backup. `replace` swaps in the backup wholesale; `merge` never loses local data:
 * it keeps the larger skein count and the more recently updated copy of each palette.
 */
export const importUserData = (json: string, mode: 'merge' | 'replace'): { stash: number; favorites: number; palettes: number } => {
    let backup: unknown;
    try {
        backup = JSON.parse(json);
    } catch {
        backup = undefined;
    }
    if (!isRecord(backup) || backup.format !== EXPORT_FORMAT || !isRecord(backup.stash)) {
        throw new Error('This file is not a Floss Color Tool backup.');
    }
    const stash = sanitizeStash(backup.stash);
    const favorites = Array.isArray(backup.favorites) ? backup.favorites.filter((key): key is string => typeof key === 'string') : [];
    const palettes = sanitizePalettes(backup.palettes);

    if (mode === 'replace') {
        stashStore.set(stash);
        favoritesStore.set(favorites);
        palettesStore.set(palettes);
    } else {
        stashStore.set(previous => {
            const next = { ...previous };
            for (const [key, entry] of Object.entries(stash)) {
                next[key] = { qty: Math.max(entry.qty, previous[key]?.qty ?? 0) };
            }
            return next;
        });
        favoritesStore.set(previous => [...new Set([...previous, ...favorites])]);
        palettesStore.set(previous => {
            const byId = new Map(previous.map(palette => [palette.id, palette]));
            for (const palette of palettes) {
                const existing = byId.get(palette.id);
                if (!existing || palette.updatedAt > existing.updatedAt) {
                    byId.set(palette.id, palette);
                }
            }
            return [...byId.values()].sort((a, b) => b.updatedAt - a.updatedAt);
        });
    }
    return { stash: Object.keys(stash).length, favorites: favorites.length, palettes: palettes.length };
};
