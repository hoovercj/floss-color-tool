import { Link2, Trash2, X } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ALL_BRAND_IDS, BrandMultiSelect } from '../components/BrandMultiSelect';
import { DeltaChip } from '../components/DeltaChip';
import { useCopyFeedback } from '../components/hooks';
import { Swatch, swatchBackground } from '../components/Swatch';
import { threadHref } from '../components/ThreadRef';
import { ThreadSearchBox } from '../components/ThreadSearchBox';
import { BRANDS, getBrand } from '../data/brands';
import { useCatalog } from '../data/catalog-context';
import { deltaE2000, readableTextColor } from '../lib/color';
import { encodePalette, parsePaletteText } from '../lib/palette-codec';
import type { Thread } from '../models/thread';
import { MAX_COMPARE, setCompare, toggleCompare, updateSettings, useCompare, useSettings } from '../state/user-data';

const DEFAULT_SEARCH_BRANDS = ['dmc', 'anchor'];

const shortLabel = (thread: Thread) => `${getBrand(thread.brandId)?.shortName} ${thread.code}`;

export const ComparePage = () => {
    const catalog = useCatalog();
    const tray = useCompare();
    const [searchParams, setSearchParams] = useSearchParams();
    const shared = searchParams.get('c');
    const { compareSearchBrands } = useSettings();
    // Saved settings may come from an older version of the site, so validate their shape.
    const brandFilter = Array.isArray(compareSearchBrands)
        ? ALL_BRAND_IDS.filter(id => compareSearchBrands.includes(id))
        : DEFAULT_SEARCH_BRANDS;
    const setBrandFilter = (brandIds: string[]) => updateSettings({ compareSearchBrands: brandIds });
    const { copied, copy } = useCopyFeedback();

    const sharedKeys = useMemo(
        () => (shared ? parsePaletteText(shared, BRANDS[0].id, catalog.lookup).items.map(item => item.key) : undefined),
        [shared, catalog],
    );
    const keys = sharedKeys ?? tray;
    const threads = keys.map(key => catalog.byKey.get(key)).filter((thread): thread is Thread => Boolean(thread));
    const editable = !sharedKeys;

    const brandKey = brandFilter.join();
    const candidates = useMemo(() => {
        const brands = new Set(brandKey.split(','));
        return catalog.all.filter(thread => brands.has(thread.brandId));
    }, [catalog, brandKey]);

    const shareUrl = `${window.location.origin}${import.meta.env.BASE_URL}compare?c=${encodePalette(threads.map(thread => ({ key: thread.key, qty: 1 })))}`;

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1>Compare colors</h1>
                    <p className="muted">Put up to {MAX_COMPARE} threads from any brand side by side.</p>
                </div>
                {threads.length > 0 && editable && (
                    <div className="row-gap">
                        <button type="button" className="btn" onClick={() => copy(shareUrl)}><Link2 size={16} /> {copied ? 'Link copied!' : 'Copy share link'}</button>
                        <button type="button" className="btn btn-ghost" onClick={() => setCompare([])}><Trash2 size={16} /> Clear</button>
                    </div>
                )}
            </div>

            {sharedKeys && (
                <div className="notice" role="status" style={{ marginBottom: 12, alignItems: 'center' }}>
                    <span style={{ flex: 1 }}>You're viewing a shared comparison.</span>
                    <button type="button" className="btn btn-sm" onClick={() => { setCompare(sharedKeys); setSearchParams({}); }}>Use as my comparison</button>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => setSearchParams({})}>Back to mine</button>
                </div>
            )}

            {editable && (
                <div className="row-gap compare-search">
                    <BrandMultiSelect value={brandFilter} onChange={setBrandFilter} label="Search in brands" />
                    <ThreadSearchBox
                        candidates={candidates}
                        selectedKeys={tray}
                        onToggle={thread => toggleCompare(thread.key)}
                        placeholder='Add a color: try "yellow", "321", "christmas red" or "#C8102E"'
                    />
                </div>
            )}

            {threads.length === 0 ? (
                <div className="empty-state">
                    Nothing to compare yet. Search above, or use the compare button on any row while <Link to="/">browsing</Link>.
                </div>
            ) : (
                <div className="stack">
                    <div className="compare-strip" aria-label="Selected colors side by side">
                        {threads.map(thread => (
                            <div key={thread.key} className="compare-swatch" style={{ background: swatchBackground(thread), color: readableTextColor(thread.hex) }}>
                                <div className="compare-swatch-info">
                                    <Link to={threadHref(thread)} className="compare-swatch-code">
                                        <span className="compare-swatch-brand">{getBrand(thread.brandId)?.shortName}</span> <span className="code">{thread.code}</span>
                                    </Link>
                                    {thread.name && <span>{thread.name}</span>}
                                    <span className="mono compare-swatch-hex">#{thread.hex}</span>
                                </div>
                                {editable && (
                                    <button type="button" className="icon-btn compare-swatch-remove" aria-label={`Remove ${shortLabel(thread)}`} title="Remove" onClick={() => toggleCompare(thread.key)}>
                                        <X size={16} />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    {threads.length > 1 && (
                        <section className="card">
                            <h2>How different they look</h2>
                            <p className="muted">Each cell shows the row's color on the left and the column's color on the right.</p>
                            <div style={{ overflowX: 'auto' }}>
                                <table className="matrix pair-matrix">
                                    <thead>
                                        <tr>
                                            <th />
                                            {threads.map(thread => (
                                                <th key={thread.key} scope="col">
                                                    <span className="matrix-thread">
                                                        <Swatch thread={thread} width={18} height={18} />
                                                        <Link to={threadHref(thread)}>{shortLabel(thread)}</Link>
                                                        {editable && (
                                                            <button type="button" className="icon-btn matrix-remove" aria-label={`Remove ${shortLabel(thread)}`} title="Remove" onClick={() => toggleCompare(thread.key)}>
                                                                <X size={13} />
                                                            </button>
                                                        )}
                                                    </span>
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {threads.map(row => (
                                            <tr key={row.key}>
                                                <th scope="row">
                                                    <span className="matrix-thread">
                                                        <Swatch thread={row} width={18} height={18} />
                                                        <Link to={threadHref(row)}>{shortLabel(row)}</Link>
                                                    </span>
                                                </th>
                                                {threads.map(column => (
                                                    <td key={column.key}>
                                                        {row.key === column.key ? (
                                                            <div className="pair-cell">
                                                                <span className="pair-cell-swatch" style={{ background: swatchBackground(row) }} />
                                                                <span className="pair-cell-label muted">Same thread</span>
                                                            </div>
                                                        ) : (
                                                            <div className="pair-cell" title={`${shortLabel(row)} | ${shortLabel(column)}`}>
                                                                <span className="pair-cell-swatch">
                                                                    <span style={{ background: swatchBackground(row) }} />
                                                                    <span style={{ background: swatchBackground(column) }} />
                                                                </span>
                                                                <DeltaChip deltaE={deltaE2000(row.lab, column.lab)} />
                                                            </div>
                                                        )}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    )}
                </div>
            )}
        </div>
    );
};
