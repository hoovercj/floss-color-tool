import type { Lab } from './color';

export interface Cluster {
    lab: Lab;
    /** Number of pixels assigned to this cluster. */
    count: number;
}

/** Small deterministic PRNG so results are stable for the same image. */
const mulberry32 = (seed: number) => () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const squaredDistance = (pixels: Float32Array, index: number, center: Float64Array, centerIndex: number) => {
    const dL = pixels[index * 3] - center[centerIndex * 3];
    const da = pixels[index * 3 + 1] - center[centerIndex * 3 + 1];
    const db = pixels[index * 3 + 2] - center[centerIndex * 3 + 2];
    return dL * dL + da * da + db * db;
};

/**
 * k-means clustering of Lab pixels (packed as [L, a, b, L, a, b, ...]) with k-means++ seeding.
 * Returns clusters sorted by size, largest first; empty clusters are dropped.
 */
export const kmeansLab = (pixels: Float32Array, k: number, maxIterations = 16, seed = 1): Cluster[] => {
    const count = pixels.length / 3;
    if (count === 0 || k <= 0) {
        return [];
    }
    k = Math.min(k, count);
    const random = mulberry32(seed);
    const centers = new Float64Array(k * 3);
    const nearestDistance = new Float64Array(count).fill(Infinity);

    // k-means++: spread initial centers out proportionally to squared distance.
    let chosen = Math.floor(random() * count);
    for (let c = 0; c < k; c++) {
        centers.set(pixels.subarray(chosen * 3, chosen * 3 + 3), c * 3);
        let total = 0;
        for (let i = 0; i < count; i++) {
            nearestDistance[i] = Math.min(nearestDistance[i], squaredDistance(pixels, i, centers, c));
            total += nearestDistance[i];
        }
        if (total === 0) {
            k = c + 1;
            break;
        }
        let threshold = random() * total;
        chosen = count - 1;
        for (let i = 0; i < count; i++) {
            threshold -= nearestDistance[i];
            if (threshold <= 0) {
                chosen = i;
                break;
            }
        }
    }

    const assignments = new Int32Array(count);
    const sums = new Float64Array(k * 3);
    const sizes = new Int32Array(k);

    for (let iteration = 0; iteration < maxIterations; iteration++) {
        let changed = 0;
        sums.fill(0);
        sizes.fill(0);
        for (let i = 0; i < count; i++) {
            let best = 0;
            let bestDistance = Infinity;
            for (let c = 0; c < k; c++) {
                const distance = squaredDistance(pixels, i, centers, c);
                if (distance < bestDistance) {
                    bestDistance = distance;
                    best = c;
                }
            }
            if (assignments[i] !== best || iteration === 0) {
                changed++;
            }
            assignments[i] = best;
            sizes[best]++;
            sums[best * 3] += pixels[i * 3];
            sums[best * 3 + 1] += pixels[i * 3 + 1];
            sums[best * 3 + 2] += pixels[i * 3 + 2];
        }
        for (let c = 0; c < k; c++) {
            if (sizes[c] > 0) {
                centers[c * 3] = sums[c * 3] / sizes[c];
                centers[c * 3 + 1] = sums[c * 3 + 1] / sizes[c];
                centers[c * 3 + 2] = sums[c * 3 + 2] / sizes[c];
            }
        }
        if (iteration > 0 && changed === 0) {
            break;
        }
    }

    const clusters: Cluster[] = [];
    for (let c = 0; c < k; c++) {
        if (sizes[c] > 0) {
            clusters.push({ lab: { L: centers[c * 3], a: centers[c * 3 + 1], b: centers[c * 3 + 2] }, count: sizes[c] });
        }
    }
    return clusters.sort((a, b) => b.count - a.count);
};
