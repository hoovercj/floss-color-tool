import { deltaE2000, hexToLab } from './color';
import { findNearest } from './matching';
import type { Thread } from '../Models/thread';

const thread = (code: string, hex: string): Thread => ({
    key: `test:${code}`,
    brandId: 'test',
    code,
    name: code,
    hex,
    type: 'solid',
    lab: hexToLab(hex),
});

const candidates = [
    thread('black', '000000'),
    thread('white', 'FFFFFF'),
    thread('red', 'FF0000'),
    thread('dark-red', '990000'),
    thread('pink', 'FF8888'),
    thread('blue', '0000FF'),
    thread('grey', '808080'),
];

describe('findNearest', () => {
    it('returns the closest candidates in ascending order, matching a brute-force sort', () => {
        const target = hexToLab('CC1111');
        const expected = candidates
            .map(c => ({ code: c.code, deltaE: deltaE2000(target, c.lab) }))
            .sort((a, b) => a.deltaE - b.deltaE)
            .slice(0, 3);

        const result = findNearest(target, candidates, 3);
        expect(result.map(m => m.thread.code)).toEqual(expected.map(e => e.code));
        expect(result.map(m => m.deltaE)).toEqual(expected.map(e => e.deltaE));
    });

    it('excludes the requested keys (e.g. the target itself)', () => {
        const red = candidates[2];
        const result = findNearest(red.lab, candidates, 2, { exclude: [red.key] });
        expect(result.map(m => m.thread.code)).not.toContain('red');
        expect(result).toHaveLength(2);
    });

    it('returns everything available when asking for more than exists', () => {
        expect(findNearest(hexToLab('123456'), candidates.slice(0, 2), 5)).toHaveLength(2);
        expect(findNearest(hexToLab('123456'), candidates, 0)).toHaveLength(0);
    });
});
