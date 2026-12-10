import { deltaE2000, type Lab } from './color';
import type { Thread } from '../Models/thread';

export interface Match {
    thread: Thread;
    deltaE: number;
}

export interface FindNearestOptions {
    /** Thread keys that should never be returned (e.g. the target itself). */
    exclude?: ReadonlySet<string> | string[];
}

/** Returns the `count` closest candidates to `target`, sorted from closest to furthest. */
export const findNearest = (
    target: Lab,
    candidates: readonly Thread[],
    count: number,
    options: FindNearestOptions = {},
): Match[] => {
    const exclude = options.exclude instanceof Set ? options.exclude : new Set(options.exclude ?? []);
    const best: Match[] = [];
    if (count <= 0) {
        return best;
    }

    for (const thread of candidates) {
        if (exclude.has(thread.key)) {
            continue;
        }
        const deltaE = deltaE2000(target, thread.lab);
        if (best.length === count && deltaE >= best[best.length - 1].deltaE) {
            continue;
        }

        let index = best.length;
        while (index > 0 && best[index - 1].deltaE > deltaE) {
            index--;
        }
        best.splice(index, 0, { thread, deltaE });
        if (best.length > count) {
            best.pop();
        }
    }
    return best;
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
