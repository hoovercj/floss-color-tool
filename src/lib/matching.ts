import { deltaE2000, type Lab } from './color';
import type { Thread } from '../models/thread';

export interface Match {
    thread: Thread;
    deltaE: number;
}

export interface FindNearestOptions {
    /** Thread keys that should never be returned (e.g. the target itself). */
    exclude?: ReadonlySet<string> | string[];
}

/** Keeps the `count` smallest items of a stream, sorted ascending by `score`. */
const insertBounded = <T>(best: { item: T; score: number }[], item: T, score: number, count: number) => {
    if (best.length === count && score >= best[count - 1].score) {
        return;
    }
    let index = best.length;
    while (index > 0 && best[index - 1].score > score) {
        index--;
    }
    best.splice(index, 0, { item, score });
    if (best.length > count) {
        best.pop();
    }
};

// Upper bound of CIEDE2000's lightness weighting S_L (reached at L = 0 or 100).
const MAX_SL = 1 + (0.015 * 2500) / Math.sqrt(20 + 2500);

const sortedByLightness = new WeakMap<readonly Thread[], Thread[]>();

const getSortedByLightness = (candidates: readonly Thread[]): Thread[] => {
    let sorted = sortedByLightness.get(candidates);
    if (!sorted) {
        sorted = [...candidates].sort((a, b) => a.lab.L - b.lab.L);
        sortedByLightness.set(candidates, sorted);
    }
    return sorted;
};

/**
 * Returns the `count` closest candidates to `target` by CIEDE2000, sorted from closest to furthest.
 *
 * This is an exact search. CIEDE2000 is always at least |ΔL| / S_L (the remaining terms form a
 * non-negative quadratic because |R_T| ≤ 2), so candidates are visited in order of increasing
 * lightness difference and the scan stops once no remaining candidate can beat the current results.
 */
export const findNearest = (
    target: Lab,
    candidates: readonly Thread[],
    count: number,
    options: FindNearestOptions = {},
): Match[] => {
    if (count <= 0 || candidates.length === 0) {
        return [];
    }
    const exclude = options.exclude instanceof Set ? options.exclude : new Set(options.exclude ?? []);
    const sorted = getSortedByLightness(candidates);

    let high = 0;
    let lowBound = sorted.length;
    while (high < lowBound) {
        const middle = (high + lowBound) >> 1;
        if (sorted[middle].lab.L < target.L) {
            high = middle + 1;
        } else {
            lowBound = middle;
        }
    }
    let low = high - 1;

    const best: { item: Thread; score: number }[] = [];
    while (low >= 0 || high < sorted.length) {
        const lowDistance = low >= 0 ? target.L - sorted[low].lab.L : Infinity;
        const highDistance = high < sorted.length ? sorted[high].lab.L - target.L : Infinity;
        const thread = lowDistance <= highDistance ? sorted[low--] : sorted[high++];
        const lightnessDifference = Math.min(lowDistance, highDistance);

        if (best.length === count && lightnessDifference / MAX_SL >= best[count - 1].score) {
            break;
        }
        if (!exclude.has(thread.key)) {
            insertBounded(best, thread, deltaE2000(target, thread.lab), count);
        }
    }
    return best.map(({ item, score }) => ({ thread: item, deltaE: score }));
};
export const findClosest = (target: Lab, candidates: readonly Thread[], options?: FindNearestOptions): Match | undefined =>
    findNearest(target, candidates, 1, options)[0];

export type MatchQuality = 'identical' | 'very-close' | 'close' | 'similar' | 'distant';

export const MATCH_QUALITY_LABELS: Record<MatchQuality, string> = {
    'identical': 'Near-identical',
    'very-close': 'Very close',
    'close': 'Close',
    'similar': 'Similar',
    'distant': 'Distant',
};

/**
 * Buckets a CIEDE2000 difference into a human friendly label. Thread colors are
 * screen approximations, so even "near-identical" matches should be checked in person.
 */
export const matchQuality = (deltaE: number): MatchQuality => {
    if (deltaE < 1.5) {
        return 'identical';
    }
    if (deltaE < 3) {
        return 'very-close';
    }
    if (deltaE < 6) {
        return 'close';
    }
    if (deltaE < 10) {
        return 'similar';
    }
    return 'distant';
};
