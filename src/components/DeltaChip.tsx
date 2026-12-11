import { MATCH_QUALITY_BANDS, matchQuality } from '../lib/matching';

/** Colored label describing how close two colors look, e.g. "Very close". */
export const DeltaChip = ({ deltaE }: { deltaE: number }) => {
    const quality = matchQuality(deltaE);
    const band = MATCH_QUALITY_BANDS.find(b => b.quality === quality)!;
    return (
        <span className="delta-chip" data-quality={quality} title={band.description}>
            {band.label}
        </span>
    );
};
