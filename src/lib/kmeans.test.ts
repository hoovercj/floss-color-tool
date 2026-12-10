import { hexToLab } from './color';
import { kmeansLab } from './kmeans';

const pack = (hexes: string[]) => new Float32Array(hexes.flatMap(hex => {
    const { L, a, b } = hexToLab(hex);
    return [L, a, b];
}));

describe('kmeansLab', () => {
    it('separates clearly distinct color groups and sorts by size', () => {
        const pixels = pack([
            ...Array(60).fill('FF0000'), ...Array(5).fill('F80808'),
            ...Array(30).fill('0000FF'),
            ...Array(10).fill('FFFFFF'),
        ]);
        const clusters = kmeansLab(pixels, 3);
        expect(clusters.map(cluster => cluster.count)).toEqual([65, 30, 10]);
        expect(clusters[1].lab.b).toBeLessThan(-50); // blue
    });

    it('is deterministic and handles k larger than the number of distinct colors', () => {
        const pixels = pack(['112233', '112233', 'AABBCC']);
        expect(kmeansLab(pixels, 5)).toEqual(kmeansLab(pixels, 5));
        expect(kmeansLab(pixels, 5).reduce((sum, cluster) => sum + cluster.count, 0)).toBe(3);
        expect(kmeansLab(new Float32Array(), 4)).toEqual([]);
    });
});
