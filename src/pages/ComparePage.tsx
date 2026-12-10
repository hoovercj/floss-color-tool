import { Link2, Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { BuyLinks } from '../components/BuyLinks';
import { DeltaChip } from '../components/DeltaChip';
import { useCopyFeedback } from '../components/hooks';
import { Swatch, swatchBackground } from '../components/Swatch';
import { ThreadActions } from '../components/ThreadActions';
import { ThreadRef } from '../components/ThreadRef';
import { BRANDS, getBrand } from '../data/brands';
import { useCatalog } from '../data/catalog-context';
import { deltaE2000 } from '../lib/color';
import { encodePalette, parsePaletteText } from '../lib/palette-codec';
import type { Thread } from '../models/thread';
import { MAX_COMPARE, setCompare, toggleCompare, useCompare } from '../state/user-data';

export const ComparePage = () => {
    const catalog = useCatalog();
    const tray = useCompare();
    const [searchParams, setSearchParams] = useSearchParams();
    const shared = searchParams.get('c');
    const [input, setInput] = useState('');
    const [inputBrand, setInputBrand] = useState(BRANDS[0].id);
    const [unknown, setUnknown] = useState<string[]>([]);
    const { copied, copy } = useCopyFeedback();

    const sharedKeys = useMemo(
        () => (shared ? parsePaletteText(shared, BRANDS[0].id, catalog.lookup).items.map(item => item.key) : undefined),
        [shared, catalog],
    );
    const keys = sharedKeys ?? tray;
    const threads = keys.map(key => catalog.byKey.get(key)).filter((thread): thread is Thread => Boolean(thread));

    const addColors = (event: FormEvent) => {
        event.preventDefault();
        const parsed = parsePaletteText(input, inputBrand, catalog.lookup);
        setUnknown(parsed.unknown);
        if (parsed.items.length) {
            setCompare([...tray.filter(key => !parsed.items.some(item => item.key === key)), ...parsed.items.map(item => item.key)].slice(-MAX_COMPARE));
            setInput('');
        }
    };

    const shareUrl = `${window.location.origin}${import.meta.env.BASE_URL}compare?c=${encodePalette(threads.map(thread => ({ key: thread.key, qty: 1 })))}`;

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1>Compare colors</h1>
                    <p className="muted">Put up to {MAX_COMPARE} threads side by side, from any brand. Add colors here or with the compare button on any row.</p>
                </div>
                {threads.length > 0 && !sharedKeys && (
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

            {!sharedKeys && (
                <form className="row-gap" onSubmit={addColors} style={{ marginBottom: 16 }}>
                    <select className="select" value={inputBrand} onChange={event => setInputBrand(event.target.value)} aria-label="Brand">
                        {BRANDS.map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
                    </select>
                    <input
                        className="input"
                        style={{ flex: '1 1 220px', maxWidth: 360 }}
                        placeholder="e.g. 310 321 or Anchor 403"
                        aria-label="Colors to add"
                        value={input}
                        onChange={event => setInput(event.target.value)}
                    />
                    <button type="submit" className="btn btn-primary"><Plus size={16} /> Add</button>
                    {unknown.length > 0 && <span className="muted">Not found: {unknown.join(', ')}</span>}
                </form>
            )}

            {threads.length === 0 ? (
                <div className="empty-state">
                    Nothing to compare yet. <Link to="/">Browse colors</Link> and use the compare button, or add codes above.
                </div>
            ) : (
                <div className="stack">
                    <div className="compare-strip" aria-label="Selected colors side by side">
                        {threads.map(thread => <div key={thread.key} style={{ background: swatchBackground(thread) }} title={`${getBrand(thread.brandId)?.name} ${thread.code}`} />)}
                    </div>

                    <div className="compare-grid">
                        {threads.map(thread => (
                            <article key={thread.key} className="compare-card">
                                <Swatch thread={thread} width="100%" height={140} />
                                {!sharedKeys && (
                                    <button type="button" className="icon-btn remove" aria-label={`Remove ${thread.code}`} onClick={() => toggleCompare(thread.key)}>
                                        <X size={16} />
                                    </button>
                                )}
                                <div className="compare-card-body stack" style={{ gap: 6 }}>
                                    <div>
                                        <ThreadRef thread={thread} swatch={false} />
                                        <div className="muted">{thread.name}</div>
                                        <div className="mono muted" style={{ fontSize: 12 }}>#{thread.hex}</div>
                                    </div>
                                    <ThreadActions thread={thread} />
                                    <BuyLinks thread={thread} placement="compare" compact />
                                </div>
                            </article>
                        ))}
                    </div>

                    {threads.length > 1 && (
                        <section className="card">
                            <h2>Color difference</h2>
                            <p className="muted">CIEDE2000 ΔE between each pair. Under ~2 is hard to distinguish on screen; over 10 is clearly different.</p>
                            <div style={{ overflowX: 'auto' }}>
                                <table className="matrix">
                                    <thead>
                                        <tr>
                                            <th />
                                            {threads.map(thread => <th key={thread.key}><ThreadRef thread={thread} /></th>)}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {threads.map(row => (
                                            <tr key={row.key}>
                                                <th><ThreadRef thread={row} /></th>
                                                {threads.map(column => (
                                                    <td key={column.key}>
                                                        {row.key === column.key ? '—' : <DeltaChip deltaE={deltaE2000(row.lab, column.lab)} compact />}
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
