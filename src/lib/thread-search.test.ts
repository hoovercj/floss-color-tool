import { loadAllBrands } from '../data/catalog';
import { labToLch } from './color-families';
import { searchThreads } from './thread-search';

const getAll = async () => Object.values(await loadAllBrands()).flat();

describe('searchThreads', () => {
    it('finds yellows across brands by their actual color, most typical first', async () => {
        const all = await getAll();
        const { results, total, colorFamily } = searchThreads('yellow', all, 40);
        expect(colorFamily?.id).toBe('yellow');
        expect(total).toBeGreaterThan(40);
        expect(new Set(results.map(thread => thread.brandId)).size).toBeGreaterThan(3);
        // Cosmo has no names at all, so its yellows can only be found by color.
        expect(searchThreads('yellow', all, 1000).results.some(thread => thread.brandId === 'cosmo')).toBe(true);
        for (const thread of results.slice(0, 20)) {
            const { h, C } = labToLch(thread.lab);
            expect(h).toBeGreaterThan(70);
            expect(h).toBeLessThan(110);
            expect(C).toBeGreaterThan(30);
        }
    });

    it('limits to a brand when the query starts with one', async () => {
        const { results } = searchThreads('anchor yellow', await getAll());
        expect(results.length).toBeGreaterThan(0);
        expect(results.every(thread => thread.brandId === 'anchor')).toBe(true);
    });

    it('combines color words with other name words', async () => {
        const { results } = searchThreads('christmas red', await getAll());
        expect(results[0].name.toLowerCase()).toContain('christmas red');
    });

    it('matches numbers against codes, exact matches first', async () => {
        const { results } = searchThreads('321', await getAll());
        expect(results[0].code).toBe('321');
        expect(results.every(thread => thread.code.toLowerCase().startsWith('321'))).toBe(true);
    });

    it('finds the closest threads to a hex color', async () => {
        const { results } = searchThreads('#000000', await getAll(), 3);
        expect(results.map(thread => thread.key)).toContain('dmc:310');
    });

    it('returns nothing for an empty query', async () => {
        expect(searchThreads('  ', await getAll()).results).toEqual([]);
    });

    it('searches codes that are words, like Classic Colorworks names', async () => {
        const { results } = searchThreads('auburn', await getAll());
        expect(results.map(thread => thread.key)).toContain('classic-colorworks:Almost Auburn');
    });
});
