import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { getBrand } from '../data/brands';
import { readableTextColor } from '../lib/color';
import type { Match } from '../lib/matching';
import type { Thread } from '../models/thread';
import { swatchBackground } from './Swatch';
import { threadHref } from './ThreadRef';

export interface MatchGroup {
    title: string;
    matches: Match[];
    empty?: string;
    /** Show the brand in each cell, for groups that can mix brands (e.g. the stash). */
    showBrand?: boolean;
}

const describe = (thread: Thread) => `${getBrand(thread.brandId)?.shortName} ${thread.code} — ${thread.name}`;

/**
 * Comparison card for one thread. The card is the thread's own color; each group of matches is a
 * seamless column inset in it, so every match touches the original (left/right) and its neighbours
 * in the ranking (up/down) without borders in between.
 */
export const ThreadMatrix = ({ thread, groups, details }: { thread: Thread; groups: MatchGroup[]; details: ReactNode }) => {
    const textColor = readableTextColor(thread.hex);

    return (
        <div>
            <div
                className="thread-matrix"
                data-on={textColor === '#000000' ? 'light' : 'dark'}
                style={{ background: swatchBackground(thread), color: textColor }}
            >
                <div className="thread-matrix-details">{details}</div>
                {groups.map(group => (
                    <section key={group.title} className="thread-matrix-column" aria-label={group.title}>
                        <h3 className="thread-matrix-head">{group.title}</h3>
                        <div className="thread-matrix-cells">
                            {group.matches.length === 0 && <div className="thread-matrix-empty">{group.empty ?? '—'}</div>}
                            {group.matches.map(match => (
                                <Link
                                    key={match.thread.key}
                                    to={threadHref(match.thread)}
                                    className="thread-matrix-cell"
                                    style={{ background: swatchBackground(match.thread), color: readableTextColor(match.thread.hex) }}
                                    title={`${describe(match.thread)} (Δ${match.deltaE.toFixed(1)})`}
                                    aria-label={`${describe(match.thread)}, difference ${match.deltaE.toFixed(1)}`}
                                >
                                    <span className="code">
                                        {group.showBrand && <span className="thread-matrix-brand">{getBrand(match.thread.brandId)?.shortName} </span>}
                                        {match.thread.code}
                                    </span>
                                    <span className="thread-matrix-delta">Δ{match.deltaE.toFixed(1)}</span>
                                </Link>
                            ))}
                        </div>
                    </section>
                ))}
            </div>
            <p className="muted thread-matrix-hint">Columns are ranked closest first. Hover a color for its name; click it to jump there.</p>
        </div>
    );
};
