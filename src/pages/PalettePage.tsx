import { ClipboardCopy, Link2, PackagePlus, Printer, Save, ShoppingCart, Trash2, Wand2 } from 'lucide-react';
import { useDeferredValue, useEffect, useId, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { BrandMultiSelect } from '../components/BrandMultiSelect';
import { BrandSelect } from '../components/BrandSelect';
import { AffiliateLabel, BuyLinks } from '../components/BuyLinks';
import { DeltaChip } from '../components/DeltaChip';
import { STASH_OPTION_ID, useCopyFeedback, useDebouncedValue, useStashThreads, useThreadPool } from '../components/hooks';
import { Swatch } from '../components/Swatch';
import { describeThread } from '../components/ThreadMatrix';
import { ThreadRef } from '../components/ThreadRef';
import { BRANDS, getBrand } from '../data/brands';
import { useCatalog } from '../data/catalog-context';
import { deltaE2000 } from '../lib/color';
import { findClosest, matchLabel, type Match } from '../lib/matching';
import { encodePalette, formatPaletteText, parsePaletteText } from '../lib/palette-codec';
import { getAmazonCartLink } from '../lib/retail';
import type { Thread } from '../models/thread';
import { addToStash, deletePalette, savePalette, usePalettes, useSettings, useStash, type PaletteItem } from '../state/user-data';

const DUPLICATE_THRESHOLD = 3;
const OWNED_SUBSTITUTE_THRESHOLD = 2;

interface ResolvedItem {
    thread: Thread;
    qty: number;
}

export const PalettePage = () => {
    const catalog = useCatalog();
    const stash = useStash();
    const stashThreads = useStashThreads();
    const palettes = usePalettes();
    const { region } = useSettings();
    const [searchParams, setSearchParams] = useSearchParams();
    const shared = searchParams.get('c');

    const [defaultBrand, setDefaultBrand] = useState(BRANDS[0].id);
    const [text, setText] = useState(() => (shared ? formatPaletteText(parsePaletteText(shared, BRANDS[0].id, catalog.lookup).items) : ''));
    const [name, setName] = useState(searchParams.get('name') ?? '');
    const [savedId, setSavedId] = useState<string>();
    const [target, setTarget] = useState<string[]>(['anchor']);
    const [countSubstitutes, setCountSubstitutes] = useState(false);
    const shareFeedback = useCopyFeedback();
    const listFeedback = useCopyFeedback();

    // Reload when navigating to a different shared palette (e.g. from the image tool).
    useEffect(() => {
        if (shared) {
            setText(formatPaletteText(parsePaletteText(shared, BRANDS[0].id, catalog.lookup).items));
            setName(searchParams.get('name') ?? '');
            setSavedId(undefined);
        }
    }, [shared, catalog, searchParams]);

    const deferredText = useDeferredValue(text);
    const parsed = useMemo(() => parsePaletteText(deferredText, defaultBrand, catalog.lookup), [deferredText, defaultBrand, catalog]);

    // Report unrecognised codes only once the user pauses typing (or leaves the field), so half-typed
    // codes aren't flagged; errors that get fixed disappear immediately.
    const [editing, setEditing] = useState(false);
    const debouncedText = useDebouncedValue(text, 1000);
    const settled = !editing || debouncedText === text;
    const debouncedUnknown = useMemo(
        () => parsePaletteText(debouncedText, defaultBrand, catalog.lookup).unknown,
        [debouncedText, defaultBrand, catalog],
    );
    const unknownToShow = settled ? parsed.unknown : debouncedUnknown.filter(token => parsed.unknown.includes(token));
    const errorId = useId();
    const items: ResolvedItem[] = useMemo(
        () => parsed.items.map(item => ({ thread: catalog.byKey.get(item.key)!, qty: item.qty })),
        [parsed, catalog],
    );

    const targetPool = useThreadPool(target);
    const conversions = useMemo(
        () => items.map(item => findClosest(item.thread.lab, targetPool)),
        [items, targetPool],
    );

    const duplicates = useMemo(() => {
        const pairs: [Thread, Thread, number][] = [];
        items.forEach((a, i) => items.slice(i + 1).forEach(b => {
            const deltaE = deltaE2000(a.thread.lab, b.thread.lab);
            if (deltaE < DUPLICATE_THRESHOLD) {
                pairs.push([a.thread, b.thread, deltaE]);
            }
        }));
        return pairs;
    }, [items]);

    const shopping = useMemo(() => items.flatMap(item => {
        const owned = stash[item.thread.key]?.qty ?? 0;
        if (owned >= item.qty) {
            return [];
        }
        if (countSubstitutes && owned === 0) {
            const substitute = findClosest(item.thread.lab, stashThreads, { exclude: [item.thread.key] });
            if (substitute && substitute.deltaE < OWNED_SUBSTITUTE_THRESHOLD) {
                return [];
            }
        }
        return [{ thread: item.thread, qty: item.qty - owned, owned }];
    }), [items, stash, stashThreads, countSubstitutes]);

    const paletteItems: PaletteItem[] = parsed.items;
    const shareUrl = `${window.location.origin}${import.meta.env.BASE_URL}palette?c=${encodePalette(paletteItems)}${name ? `&name=${encodeURIComponent(name)}` : ''}`;
    const cartLink = getAmazonCartLink(shopping, region, 'shopping-list');

    const useConverted = () => {
        const converted = new Map<string, number>();
        conversions.forEach((match, index) => {
            if (match) {
                converted.set(match.thread.key, (converted.get(match.thread.key) ?? 0) + items[index].qty);
            }
        });
        setText(formatPaletteText([...converted].map(([key, qty]) => ({ key, qty }))));
    };

    const save = () => {
        const saved = savePalette({ id: savedId, name: name.trim() || 'Untitled palette', items: paletteItems });
        setSavedId(saved.id);
        setName(saved.name);
    };

    const shoppingText = shopping.map(({ thread, qty }) => [getBrand(thread.brandId)?.name, thread.code, thread.name].filter(Boolean).join(' ') + ` × ${qty}`).join('\n');

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1>Palette</h1>
                    <p className="muted">Paste the floss list from a pattern to convert it, check what you own, and get a shopping list.</p>
                </div>
            </div>

            <div className="two-col">
                <section className="card stack">
                    <div className="row-gap">
                        <input className="input" style={{ flex: 1 }} placeholder="Palette name (optional)" aria-label="Palette name" value={name} onChange={event => setName(event.target.value)} />
                        <label className="field">
                            Default brand
                            <BrandSelect value={defaultBrand} onChange={setDefaultBrand} />
                        </label>
                    </div>
                    <textarea
                        className="textarea"
                        style={{ minHeight: 140 }}
                        value={text}
                        onChange={event => {
                            setText(event.target.value);
                            setEditing(true);
                        }}
                        onBlur={() => setEditing(false)}
                        aria-label="Palette colors"
                        aria-invalid={unknownToShow.length > 0}
                        aria-describedby={unknownToShow.length > 0 ? errorId : undefined}
                        placeholder={'310 321x2 3865 B5200\nAnchor 403 1'}
                    />
                    {unknownToShow.length > 0 && (
                        <p className="field-error" id={errorId} role="alert">
                            Not recognised: {unknownToShow.join(', ')}
                        </p>
                    )}
                    <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                        Separate codes with spaces, commas or new lines. Add quantities after the code using <span className="mono">x2</span>, for example <span className="mono">ECRUx2</span>. Type a brand name to switch brands.
                    </p>
                    <div className="row-gap">
                        <button type="button" className="btn btn-primary" onClick={save} disabled={items.length === 0}><Save size={16} /> {savedId ? 'Update saved palette' : 'Save palette'}</button>
                        <button type="button" className="btn" onClick={() => shareFeedback.copy(shareUrl)} disabled={items.length === 0}>
                            <Link2 size={16} /> {shareFeedback.copied ? 'Link copied!' : 'Copy share link'}
                        </button>
                        {(text || shared) && (
                            <button type="button" className="btn btn-ghost" onClick={() => { setText(''); setName(''); setSavedId(undefined); setSearchParams({}); }}>
                                <Trash2 size={16} /> Clear
                            </button>
                        )}
                    </div>
                    {items.length > 0 && (
                        <div className="palette-strip" aria-label="Palette preview">
                            {items.map(item => <Swatch key={item.thread.key} thread={item.thread} title={describeThread(item.thread)} />)}
                        </div>
                    )}
                </section>

                <section className="card">
                    <h2>Saved palettes</h2>
                    {palettes.length === 0 ? (
                        <p className="muted">Saved palettes stay in this browser and are included in your stash backups.</p>
                    ) : (
                        <ul className="match-list">
                            {palettes.map(palette => (
                                <li key={palette.id} style={{ gridTemplateColumns: 'minmax(0, 1fr) auto auto' }}>
                                    <button
                                        type="button"
                                        className="btn btn-ghost btn-sm"
                                        style={{ justifyContent: 'flex-start', overflow: 'hidden' }}
                                        onClick={() => { setText(formatPaletteText(palette.items)); setName(palette.name); setSavedId(palette.id); setSearchParams({}); }}
                                    >
                                        <span className="palette-strip" style={{ flexWrap: 'nowrap' }}>
                                            {palette.items.slice(0, 6).map(item => {
                                                const thread = catalog.byKey.get(item.key);
                                                return thread && <Swatch key={item.key} thread={thread} width={14} height={14} />;
                                            })}
                                        </span>
                                        {palette.name}
                                    </button>
                                    <span className="badge">{palette.items.length}</span>
                                    <button type="button" className="icon-btn" aria-label={`Delete ${palette.name}`} onClick={() => window.confirm(`Delete “${palette.name}”?`) && deletePalette(palette.id)}>
                                        <Trash2 size={15} />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>

            {items.length > 0 && (
                <div className="stack" style={{ marginTop: 16 }}>
                    {duplicates.length > 0 && (
                        <p className="notice">
                            <span>
                                <strong>Very similar colors in this palette:</strong>{' '}
                                {duplicates.map(([a, b, deltaE]) => `${a.code} & ${b.code} (${matchLabel(deltaE).toLowerCase()})`).join(', ')}. These may be hard to tell apart once stitched.
                            </span>
                        </p>
                    )}

                    <section className="card">
                        <div className="page-header">
                            <h2>Convert</h2>
                            <div className="row-gap">
                                <div className="field">
                                    Convert to
                                    <BrandMultiSelect
                                        value={target}
                                        onChange={setTarget}
                                        label="Convert to"
                                        extraOptions={[{ id: STASH_OPTION_ID, label: `My stash (${stashThreads.length})` }]}
                                    />
                                </div>
                                <button type="button" className="btn btn-sm" onClick={useConverted} disabled={conversions.every(match => !match)}>
                                    <Wand2 size={14} /> Use converted colors
                                </button>
                            </div>
                        </div>
                        {target.length === 1 && target[0] === STASH_OPTION_ID && stashThreads.length === 0 && (
                            <p className="muted">Add colors to <Link to="/stash">your stash</Link> to see the closest thing you already own.</p>
                        )}
                        {target.length === 0 && <p className="muted">Choose at least one brand to convert to.</p>}
                        <div style={{ overflowX: 'auto' }}>
                            <table className="list-table">
                                <thead>
                                    <tr><th>Color</th><th>Name</th><th>Qty</th><th>You own</th><th>Converted</th><th>Match</th></tr>
                                </thead>
                                <tbody>
                                    {items.map((item, index) => (
                                        <ConversionRow key={item.thread.key} item={item} owned={stash[item.thread.key]?.qty ?? 0} match={conversions[index]} />
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section className="card">
                        <div className="page-header">
                            <h2><ShoppingCart size={18} style={{ verticalAlign: '-3px' }} /> Shopping list</h2>
                            <div className="row-gap no-print">
                                <label className="field" title="Skip colors where you own something very close or near-exact">
                                    <input type="checkbox" checked={countSubstitutes} onChange={event => setCountSubstitutes(event.target.checked)} />
                                    Skip colors I have a very close substitute for
                                </label>
                            </div>
                        </div>
                        {shopping.length === 0 ? (
                            <p className="muted">You already own everything in this palette. Happy stitching!</p>
                        ) : (
                            <>
                                <p className="muted">
                                    {shopping.length} of {items.length} colors to buy, {shopping.reduce((sum, item) => sum + item.qty, 0)} skeins in total. Based on <Link to="/stash">your stash</Link>.
                                </p>
                                <table className="list-table">
                                    <thead><tr><th>Color</th><th>Name</th><th>Buy</th><th className="no-print"><span className="visually-hidden">Links</span></th></tr></thead>
                                    <tbody>
                                        {shopping.map(({ thread, qty, owned }) => (
                                            <tr key={thread.key}>
                                                <td><ThreadRef thread={thread} /></td>
                                                <td className="muted">{thread.name}</td>
                                                <td>{qty}{owned > 0 && <span className="muted"> (own {owned})</span>}</td>
                                                <td className="no-print"><BuyLinks thread={thread} placement="shopping-list" compact /></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                <div className="row-gap no-print" style={{ marginTop: 12 }}>
                                    {cartLink && (
                                        <a className="btn btn-primary" href={cartLink.url} target="_blank" rel="sponsored noopener noreferrer">
                                            <ShoppingCart size={16} /> Add {shopping.length - cartLink.missing.length} to Amazon cart
                                        </a>
                                    )}
                                    {cartLink && <AffiliateLabel />}
                                    {cartLink && <span className="muted" style={{ fontSize: 12 }}>Sends the listed items and quantities to Amazon to fill your cart.</span>}
                                    <button type="button" className="btn" onClick={() => listFeedback.copy(shoppingText)}>
                                        <ClipboardCopy size={16} /> {listFeedback.copied ? 'Copied!' : 'Copy list'}
                                    </button>
                                    <button type="button" className="btn" onClick={() => window.print()}><Printer size={16} /> Print</button>
                                    <button type="button" className="btn" onClick={() => addToStash(shopping.map(({ thread, qty }) => ({ key: thread.key, qty })))}>
                                        <PackagePlus size={16} /> Bought them — add to stash
                                    </button>
                                </div>
                            </>
                        )}
                    </section>
                </div>
            )}
        </div>
    );
};

const ConversionRow = ({ item, owned, match }: { item: ResolvedItem; owned: number; match: Match | undefined }) => (
    <tr>
        <td><ThreadRef thread={item.thread} /></td>
        <td className="muted">{item.thread.name}</td>
        <td>{item.qty}</td>
        <td>{owned > 0 ? owned : <span className="muted">—</span>}</td>
        <td>{match ? <ThreadRef thread={match.thread} /> : <span className="muted">—</span>}</td>
        <td>{!match ? null : match.thread.key === item.thread.key ? <span className="muted">Already in this brand</span> : <DeltaChip deltaE={match.deltaE} />}</td>
    </tr>
);
