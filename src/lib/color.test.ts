import convert from 'color-convert';
// @ts-expect-error delta-e ships without type declarations
import DeltaE from 'delta-e';
import { deltaE2000, hexToLab, labToHex, rgbToHex, type Lab } from './color';

describe('deltaE2000', () => {
    // Reference pairs from Sharma, Wu & Dalal (2005), "The CIEDE2000 Color-Difference Formula".
    it.each<[Lab, Lab, number]>([
        [{ L: 50, a: 2.6772, b: -79.7751 }, { L: 50, a: 0, b: -82.7485 }, 2.0425],
        [{ L: 50, a: 0, b: 0 }, { L: 50, a: -1, b: 2 }, 2.3669],
        [{ L: 50, a: 2.5, b: 0 }, { L: 73, a: 25, b: -18 }, 27.1492],
        [{ L: 60.2574, a: -34.0099, b: 36.2677 }, { L: 60.4626, a: -34.1751, b: 39.4387 }, 1.2644],
        [{ L: 22.7233, a: 20.0904, b: -46.694 }, { L: 23.0331, a: 14.973, b: -42.5619 }, 2.0373],
    ])('matches the published value for %o vs %o', (lab1, lab2, expected) => {
        expect(deltaE2000(lab1, lab2)).toBeCloseTo(expected, 4);
        expect(deltaE2000(lab2, lab1)).toBeCloseTo(expected, 4);
    });

    it('agrees with the delta-e package used by the previous build', () => {
        const hexes = ['FAFAFF', '000000', 'AD203E', '005879', '87A623', 'EDDEC4', '7665AB', 'FF6175'];
        for (const a of hexes) {
            for (const b of hexes) {
                const [L1, A1, B1] = convert.hex.lab.raw(a);
                const [L2, A2, B2] = convert.hex.lab.raw(b);
                const expected = DeltaE.getDeltaE00({ L: L1, A: A1, B: B1 }, { L: L2, A: A2, B: B2 });
                expect(deltaE2000(hexToLab(a), hexToLab(b))).toBeCloseTo(expected, 1);
            }
        }
    });
});

describe('Lab conversion', () => {
    it.each(['FFFFFF', '000000', 'AD203E', '005879', '87A623', '7665AB'])('converts #%s like color-convert', hex => {
        const [L, a, b] = convert.hex.lab.raw(hex);
        const lab = hexToLab(hex);
        expect(lab.L).toBeCloseTo(L, 1);
        expect(lab.a).toBeCloseTo(a, 1);
        expect(lab.b).toBeCloseTo(b, 1);
    });

    it.each(['FFFFFF', '000000', 'AD203E', '005879', '01FE80'])('round-trips #%s through Lab', hex => {
        expect(labToHex(hexToLab(hex))).toBe(hex);
    });

    it('clamps out-of-gamut channels', () => {
        expect(rgbToHex([300, -5, 127.6])).toBe('FF0080');
    });
});
