import { createPersistentStore } from './storage';
import { addToStash, detectRegion, exportUserData, favoritesStore, importUserData, palettesStore, setStashQty, stashStore, toggleCompare, compareStore, MAX_COMPARE } from './user-data';

beforeEach(() => {
    localStorage.clear();
    stashStore.reset();
    favoritesStore.reset();
    palettesStore.reset();
    compareStore.reset();
});

describe('createPersistentStore', () => {
    it('persists across store instances and migrates older versions', () => {
        const v1 = createPersistentStore<string[]>({ key: 'test', version: 1, defaultValue: [] });
        v1.set(['a']);

        expect(createPersistentStore<string[]>({ key: 'test', version: 1, defaultValue: [] }).get()).toEqual(['a']);

        const v2 = createPersistentStore<{ items: string[] }>({
            key: 'test',
            version: 2,
            defaultValue: { items: [] },
            migrate: (data, from) => (from === 1 ? { items: data as string[] } : undefined),
        });
        expect(v2.get()).toEqual({ items: ['a'] });
    });

    it('falls back to the default value for corrupt data', () => {
        localStorage.setItem('floss-color-tool:broken', '{not json');
        expect(createPersistentStore({ key: 'broken', version: 1, defaultValue: 42 }).get()).toBe(42);
    });
});

describe('user data', () => {
    it('adds quantities and removes entries at zero', () => {
        addToStash([{ key: 'dmc:310', qty: 2 }]);
        addToStash([{ key: 'dmc:310', qty: 1 }]);
        expect(stashStore.get()['dmc:310'].qty).toBe(3);
        setStashQty('dmc:310', 0);
        expect(stashStore.get()['dmc:310']).toBeUndefined();
    });

    it('keeps only the most recent compare entries', () => {
        for (let i = 0; i <= MAX_COMPARE; i++) {
            toggleCompare(`dmc:${i}`);
        }
        expect(compareStore.get()).toHaveLength(MAX_COMPARE);
        expect(compareStore.get()[0]).toBe('dmc:1');
    });

    it('round-trips a backup, merging without losing newer local data, or replacing', () => {
        addToStash([{ key: 'dmc:310', qty: 1 }]);
        favoritesStore.set(['dmc:321']);
        palettesStore.set([{ id: 'p1', name: 'Old', items: [{ key: 'dmc:310', qty: 1 }], updatedAt: 1 }]);
        const backup = JSON.stringify(exportUserData());

        stashStore.set({ 'anchor:403': { qty: 1 }, 'dmc:310': { qty: 3 } });
        favoritesStore.set(['anchor:1']);
        palettesStore.set([{ id: 'p1', name: 'Newer', items: [], updatedAt: 2 }]);
        importUserData(backup, 'merge');
        expect(stashStore.get()).toEqual({ 'anchor:403': { qty: 1 }, 'dmc:310': { qty: 3 } });
        expect(favoritesStore.get()).toEqual(['anchor:1', 'dmc:321']);
        expect(palettesStore.get().map(p => p.name)).toEqual(['Newer']);

        importUserData(backup, 'replace');
        expect(stashStore.get()).toEqual({ 'dmc:310': { qty: 1 } });
        expect(palettesStore.get().map(p => p.name)).toEqual(['Old']);
        expect(() => importUserData('{"hello":1}', 'merge')).toThrow(/not a Floss Color Tool backup/);
        expect(() => importUserData('not json', 'merge')).toThrow(/not a Floss Color Tool backup/);
    });

    it('drops malformed entries from a backup instead of storing them', () => {
        importUserData(JSON.stringify({
            format: 'floss-color-tool-backup',
            stash: { 'dmc:310': { qty: 2 }, 'dmc:321': { qty: -1 }, broken: { qty: 1 } },
            palettes: [{ id: 'ok', name: 'Ok', items: [{ key: 'dmc:310', qty: 1 }, { key: 5 }], updatedAt: 1 }, { name: 'no id' }, { id: 'x' }],
        }), 'replace');
        expect(stashStore.get()).toEqual({ 'dmc:310': { qty: 2 } });
        expect(palettesStore.get()).toEqual([{ id: 'ok', name: 'Ok', items: [{ key: 'dmc:310', qty: 1 }], updatedAt: 1 }]);
    });
});

describe('detectRegion', () => {
    it.each([['en-US', 'us'], ['en', 'us'], ['en-CA', 'ca'], ['fr-CA', 'ca'], ['en-GB', 'uk'], ['de-DE', 'de'], ['nl', 'de'], ['ja-JP', 'us']])('%s -> %s', (language, region) => {
        expect(detectRegion(language)).toBe(region);
    });
});
