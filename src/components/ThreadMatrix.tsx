import { Plus, RotateCcw, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { BRANDS, getBrand } from '../data/brands';
import { readableTextColor } from '../lib/color';
import type { Match } from '../lib/matching';
import { matchLabel } from '../lib/matching';
import type { Thread } from '../models/thread';
import { BrandSelect } from './BrandSelect';
import { swatchBackground } from './Swatch';
import { threadHref } from './ThreadRef';

export interface MatchGroup {
    id: string;
    title: string;
    matches: Match[];
    empty?: string;
    /** Show the brand in each cell, for groups that can mix brands (e.g. the stash). */
    showBrand?: boolean;
    /** When set, the column gets a button to remove it. */
    onRemove?: () => void;
}

interface ThreadMatrixProps {
    thread: Thread;
    groups: MatchGroup[];
    details: ReactNode;
    /** Adds a brand column; brands in `excludeFromAdd` are not offered. */
    onAdd?: (brandId: string) => void;
    excludeFromAdd?: string[];
    /** Restores the default columns; the button is disabled while `canReset` is false. */
    onReset?: () => void;
    canReset?: boolean;
}

export const describeThread = (thread: Thread) =>
    `${getBrand(thread.brandId)?.shortName} ${thread.code}${thread.name ? ` — ${thread.name}` : ''}`;

/**
 * Comparison card for one thread. The card is the thread's own color; each group of matches is a
 * seamless column inset in it, so every match touches the original (left/right) and its neighbours
 * in the ranking (up/down) without borders in between.
 */
export const ThreadMatrix = ({ thread, groups, details, onAdd, excludeFromAdd = [], onReset, canReset = false }: ThreadMatrixProps) => {
    const textColor = readableTextColor(thread.hex);
    const canAdd = Boolean(onAdd) && BRANDS.some(brand => !excludeFromAdd.includes(brand.id));

    return (
        <div>
            <div className="thread-matrix-scroll">
            <div
                className="thread-matrix"
                data-on={textColor === '#000000' ? 'light' : 'dark'}
                style={{ background: swatchBackground(thread), color: textColor }}
            >
                <div className="thread-matrix-details">{details}</div>
                {groups.map(group => (
                    <section key={group.id} className="thread-matrix-column" aria-label={group.title}>
                        <div className="thread-matrix-head">
                            <h3>{group.title}</h3>
                            {group.onRemove && (
                                <button type="button" className="icon-btn thread-matrix-remove" onClick={group.onRemove} aria-label={`Remove ${group.title} column`} title="Remove column">
                                    <X size={14} />
                                </button>
                            )}
                        </div>
                        <div className="thread-matrix-cells">
                            {group.matches.length === 0 && <div className="thread-matrix-empty">{group.empty ?? '—'}</div>}
                            {group.matches.map(match => (
                                <Link
                                    key={match.thread.key}
                                    to={threadHref(match.thread)}
                                    className="thread-matrix-cell"
                                    style={{ background: swatchBackground(match.thread), color: readableTextColor(match.thread.hex) }}
                                    title={`${describeThread(match.thread)} (${matchLabel(match.deltaE)})`}
                                    aria-label={`${describeThread(match.thread)}, ${matchLabel(match.deltaE).toLowerCase()}`}
                                >
                                    <span className="code">
                                        {group.showBrand && <span className="thread-matrix-brand">{getBrand(match.thread.brandId)?.shortName} </span>}
                                        {match.thread.code}
                                    </span>
                                    <span className="thread-matrix-delta">{matchLabel(match.deltaE)}</span>
                                </Link>
                            ))}
                        </div>
                    </section>
                ))}
                {(canAdd || onReset) && (
                    <div className="thread-matrix-tools">
                        <div className="thread-matrix-tools-head">
                            {onReset && (
                                <button
                                    type="button"
                                    className="icon-btn thread-matrix-reset"
                                    onClick={onReset}
                                    disabled={!canReset}
                                    aria-label="Reset to the default brand columns"
                                    title={canReset ? 'Reset to the default brand columns' : 'Showing the default brand columns'}
                                >
                                    <RotateCcw size={15} />
                                </button>
                            )}
                        </div>
                        {canAdd && onAdd && (
                            <div className="thread-matrix-add">
                                {/* A transparent native select over the "+" gives an accessible, mobile-friendly picker. */}
                                <span className="thread-matrix-add-button" aria-hidden><Plus size={18} /></span>
                                <BrandSelect
                                    className="thread-matrix-add-select"
                                    value=""
                                    placeholder="Add a brand column…"
                                    exclude={excludeFromAdd}
                                    onChange={onAdd}
                                    aria-label="Add a brand column"
                                    title="Add a brand column"
                                />
                            </div>
                        )}
                    </div>
                )}
            </div>
            </div>
            <p className="muted thread-matrix-hint">Columns are ranked closest first. Hover a color for its name; click it to jump there.</p>
        </div>
    );
};
