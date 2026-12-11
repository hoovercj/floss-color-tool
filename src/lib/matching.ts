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

export type MatchQuality = 'identical' | 'virtually-identical' | 'very-close' | 'close' | 'noticeable' | 'different' | 'very-different';

interface QualityBand {
    quality: MatchQuality;
    label: string;
    /** Exclusive upper bound of the CIEDE2000 difference for this band. */
    below: number;
    description: string;
}

/**
 * Human-friendly bands for a CIEDE2000 (ΔE00) difference, based on published thresholds:
 * - < 1: below the 50:50 perceptibility threshold (ΔE00 0.8, Paravina et al. 2015; 1.25–1.3, Ghinea et al. 2010).
 * - < 2: below the 50:50 acceptability threshold (ΔE00 1.8, Paravina et al. 2015; ≈2.25, Ghinea et al. 2010).
 * - < 3.5: noticed even by untrained observers (Mokrzycki & Tatol 2011, ΔE76 2–3.5 ≈ ΔE00 1.3–2.3;
 *   ISO 105-A02 grey scale grades 3–4..3).
 * - < 6: "clear difference" / "two different colors" (Mokrzycki & Tatol, ΔE76 3.5–5+; ISO 12647-2 tolerance ΔE*ab 5).
 * - < 12: ISO 105-A02 grey scale grade 2..1-2 (ΔE*ab 6.8–9.6, ≈ ΔE00 6–8.5).
 * - ≥ 12: grey scale grade 1 (ΔE*ab 13.6). CIEDE2000 is only validated for small differences, so the upper
 *   bands are conventions rather than measured thresholds.
 * Thread colors are screen approximations, so even identical matches should be checked against real skeins.
 */
export const MATCH_QUALITY_BANDS: QualityBand[] = [
    { quality: 'identical', label: 'Identical', below: 0.05, description: 'The same color.' },
    { quality: 'virtually-identical', label: 'Virtually identical', below: 1, description: 'You can\'t tell them apart.' },
    { quality: 'very-close', label: 'Very close', below: 2, description: 'Only a careful side-by-side look shows a difference.' },
    { quality: 'close', label: 'Close', below: 3.5, description: 'Visibly different side by side, but an acceptable substitute.' },
    { quality: 'noticeable', label: 'Noticeably different', below: 6, description: 'A clear difference you would see in the stitched piece.' },
    { quality: 'different', label: 'Different', below: 12, description: 'A different shade or color.' },
    { quality: 'very-different', label: 'Very different', below: Infinity, description: 'Different colors entirely.' },
];

export const MATCH_QUALITY_LABELS = Object.fromEntries(MATCH_QUALITY_BANDS.map(band => [band.quality, band.label])) as Record<MatchQuality, string>;

export const matchQuality = (deltaE: number): MatchQuality =>
    MATCH_QUALITY_BANDS.find(band => deltaE < band.below)!.quality;

export const matchLabel = (deltaE: number): string => MATCH_QUALITY_LABELS[matchQuality(deltaE)];
