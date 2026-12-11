import { buildCatalog } from '../data/catalog-context';
import { loadAllBrands } from '../data/catalog';
import { encodePalette, formatPaletteText, parsePaletteText } from './palette-codec';

const getCatalog = async () => buildCatalog(await loadAllBrands());

describe('parsePaletteText', () => {
    it('parses codes with quantities, brand switches and mixed separators', async () => {
        const { lookup } = await getCatalog();
        const result = parsePaletteText('310, 321x2; b5200\nAnchor 403*3 1(2) DMC 3865 nope', 'dmc', lookup);
        expect(result.items).toEqual([
            { key: 'dmc:310', qty: 1 },
            { key: 'dmc:321', qty: 2 },
            { key: 'dmc:B5200', qty: 1 },
            { key: 'anchor:403', qty: 3 },
            { key: 'anchor:1', qty: 2 },
            { key: 'dmc:3865', qty: 1 },
        ]);
        expect(result.unknown).toEqual(['nope']);
    });

    it('merges repeated codes and accepts zero-padded numbers', async () => {
        const { lookup } = await getCatalog();
        expect(parsePaletteText('310 310x2 01', 'dmc', lookup).items).toEqual([
            { key: 'dmc:310', qty: 3 },
            { key: 'dmc:1', qty: 1 },
        ]);
        expect(parsePaletteText('Madeira 101 Kreinik 1', 'dmc', lookup).items).toEqual([
            { key: 'madeira:0101', qty: 1 },
            { key: 'kreinik:001', qty: 1 },
        ]);
    });

    it('recognises multi-word brand names and aliases', async () => {
        const { lookup } = await getCatalog();
        const result = parsePaletteText('Weeks Dye Works 1083, DMC Light Effects E168; WDW 1086 J&P Coats 0201', 'dmc', lookup);
        expect(result.items.map(item => item.key)).toEqual([
            'weeks-dye-works:1083',
            'dmc-light-effects:E168',
            'weeks-dye-works:1086',
            'jp-coats:0201',
        ]);
        expect(result.unknown).toEqual([]);
    });

    it('round-trips through the share-link encoding and the editable text format', async () => {
        const { lookup } = await getCatalog();
        const items = [
            { key: 'dmc:310', qty: 2 },
            { key: 'dmc:ECRU', qty: 1 },
            { key: 'anchor:403', qty: 1 },
            { key: 'dmc-light-effects:E168', qty: 1 },
            { key: 'classic-colorworks:Almost Auburn', qty: 1 },
        ];
        const encoded = encodePalette(items);
        expect(encoded).toBe('dmc:310*2,ECRU,anchor:403,dmc-light-effects:E168,classic-colorworks:Almost_Auburn');
        expect(parsePaletteText(encoded, 'anchor', lookup).items).toEqual(items);
        expect(parsePaletteText(formatPaletteText(items), 'anchor', lookup).items).toEqual(items);
    });
});
