import { MATCH_QUALITY_LABELS, matchQuality } from '../lib/matching';

export const DeltaChip = ({ deltaE, compact = false }: { deltaE: number; compact?: boolean }) => {
    const quality = matchQuality(deltaE);
    const label = MATCH_QUALITY_LABELS[quality];
    return (
        <span
            className="delta-chip"
            data-quality={quality}
            title={`${label} — color difference ΔE ${deltaE.toFixed(1)} (CIEDE2000). Under ~2 is hard to tell apart on screen.`}
        >
            {compact ? `Δ${deltaE.toFixed(1)}` : <>{label} <span className="muted">·</span> Δ{deltaE.toFixed(1)}</>}
        </span>
    );
};
