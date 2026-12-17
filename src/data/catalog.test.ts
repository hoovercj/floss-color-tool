import { BRANDS } from './brands';
import { loadAllBrands } from './catalog';
import { parseThreadCsv } from './parse-threads';

describe('thread data', () => {
    it.each(BRANDS.map(brand => brand.id))('%s has unique codes and valid colors', async brandId => {
        const threads = (await loadAllBrands())[brandId];
        expect(threads.length).toBeGreaterThan(10);

        const codes = threads.map(thread => thread.code);
        expect(new Set(codes).size).toBe(codes.length);
        for (const thread of threads) {
            // Names are optional: some brands (e.g. Cosmo) only publish numbers.
            expect(thread.code).not.toBe('');
            expect(Number.isFinite(thread.lab.L)).toBe(true);
        }
    });
});

describe('parseThreadCsv', () => {
    const brand = BRANDS[0];

    it('handles quoted values and variegated stops', () => {
        const [quoted, variegated] = parseThreadCsv(
            'code,name,hex\n1,"Red, Bright",FF0000\n2,Sunset,FF0000|0000FF',
            brand,
        );
        expect(quoted.name).toBe('Red, Bright');
        expect(quoted.type).toBe('solid');
        expect(variegated.type).toBe('variegated');
        expect(variegated.stops).toEqual(['FF0000', '0000FF']);
        expect(variegated.hex).not.toBe('FF0000');
    });

    it('rejects rows with invalid colors', () => {
        expect(() => parseThreadCsv('code,name,hex\n1,Oops,XYZ', brand)).toThrow(/line 2/);
    });

    it('drops names that only repeat the code', () => {
        const [thread] = parseThreadCsv('code,name,hex\nAlmost Auburn,Almost Auburn,8A453D', brand);
        expect(thread.code).toBe('Almost Auburn');
        expect(thread.name).toBe('');
    });
});
