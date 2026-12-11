import { ChevronRight, Search } from 'lucide-react';
import { memo, useDeferredValue, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { BuyLinks } from '../components/BuyLinks';
import { DeltaChip } from '../components/DeltaChip';
import { nearestInPool, useProgressiveCount, useScrollToHash, useStashThreads, useToolbarHeight } from '../components/hooks';
import { Swatch } from '../components/Swatch';
import { ThreadActions } from '../components/ThreadActions';
import { ThreadMatrix, type MatchGroup } from '../components/ThreadMatrix';
import { ThreadRef, threadHref } from '../components/ThreadRef';
import { BRANDS, getBrand } from '../data/brands';
import { useCatalog } from '../data/catalog-context';
import type { Brand, Thread } from '../models/thread';
import { updateSettings, useFavorites, useSettings, useStash, type MatchScope } from '../state/user-data';

type RowFilter = 'all' | 'owned' | 'favorites';

const SIMILAR_COUNT = 5;

export const defaultCompareBrand = (brandId: string): string => (brandId === 'dmc' ? 'anchor' : 'dmc');

export const BrowsePage = () => {
    const { brandId } = useParams<{ brandId?: string }>();
    const brand = getBrand(brandId) ?? BRANDS[0];
    const catalog = useCatalog();
    const settings = useSettings();
    const stash = useStash();
    const favorites = useFavorites();
    const stashThreads = useStashThreads();
    const { hash } = useLocation();

    const [query, setQuery] = useState('');
    const [rowFilter, setRowFilter] = useState<RowFilter>('all');
    const deferredQuery = useDeferredValue(query.trim().toLowerCase());
    const toolbarRef = useRef<HTMLDivElement>(null);
    useToolbarHeight(toolbarRef);

    const scope = settings.matchScope;
    const compareBrandId = settings.compareBrand[brand.id] ?? defaultCompareBrand(brand.id);
    const compareBrand = getBrand(compareBrandId) ?? BRANDS[0];

    const threads = catalog.threadsByBrand[brand.id];
    const similarPool = scope === 'stash' ? stashThreads : threads;
    const bestPool = scope === 'stash' ? stashThreads : catalog.threadsByBrand[compareBrand.id];

    const rows = useMemo(() => threads.filter(thread => {
        if (rowFilter === 'owned' && !stash[thread.key]) {
            return false;
        }
        if (rowFilter === 'favorites' && !favorites.includes(thread.key)) {
            return false;
        }
        return !deferredQuery
            || thread.code.toLowerCase().includes(deferredQuery)
            || thread.name.toLowerCase().includes(deferredQuery)
            || thread.hex.toLowerCase() === deferredQuery.replace('#', '');
    }), [threads, rowFilter, stash, favorites, deferredQuery]);

    const targetCode = hash ? decodeURIComponent(hash.slice(1)) : undefined;
    const targetIndex = targetCode ? rows.findIndex(thread => thread.code === targetCode) : -1;
    const visibleCount = useProgressiveCount(rows.length, targetIndex + 20);
    useScrollToHash(visibleCount > targetIndex);

    const setScope = (matchScope: MatchScope) => updateSettings({ matchScope });

    return (
        <div className="page">
            <div className="toolbar" ref={toolbarRef}>
                <nav className="segmented" aria-label="Brand">
                    {BRANDS.map(b => (
                        <Link key={b.id} to={`/${b.id}`} aria-current={b.id === brand.id ? 'page' : undefined}>{b.name}</Link>
                    ))}
                </nav>
                <label className="field" style={{ flex: '1 1 180px' }}>
                    <Search size={16} aria-hidden />
                    <input
                        className="input input-search"
                        type="search"
                        placeholder={`Search ${brand.name} by number or name`}
                        aria-label={`Search ${brand.name} colors`}
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                    />
                </label>
                <div className="segmented" role="group" aria-label="Show">
                    {(['all', 'owned', 'favorites'] as RowFilter[]).map(value => (
                        <button key={value} type="button" aria-pressed={rowFilter === value} onClick={() => setRowFilter(value)}>
                            {value === 'all' ? 'All' : value === 'owned' ? 'Owned' : 'Favorites'}
                        </button>
                    ))}
                </div>
                <div className="segmented" role="group" aria-label="Find matches in">
                    <button type="button" aria-pressed={scope === 'all'} onClick={() => setScope('all')} title="Match against every color">All colors</button>
                    <button type="button" aria-pressed={scope === 'stash'} onClick={() => setScope('stash')} title="Only suggest colors you own">My stash</button>
                </div>
                {scope === 'all' && (
                    <label className="field">
                        Match in
                        <select
                            className="select"
                            value={compareBrand.id}
                            onChange={event => updateSettings({ compareBrand: { ...settings.compareBrand, [brand.id]: event.target.value } })}
                        >
                            {BRANDS.filter(b => b.id !== brand.id).map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </select>
                    </label>
                )}
            </div>

            {scope === 'stash' && stashThreads.length === 0 && (
                <p className="notice" role="status">
                    <span>
                        Your stash is empty, so there's nothing to match against yet. Add colors you own with the package button on any row, or paste a list on the <Link to="/stash">My stash</Link> page.
                    </span>
                </p>
            )}

            <table className="thread-table">
                <caption className="visually-hidden">{brand.name} colors with their closest matches</caption>
                <thead>
                    <tr>
                        <th className="col-expand"><span className="visually-hidden">Details</span></th>
                        <th className="col-swatch">Color</th>
                        <th className="col-code">#</th>
                        <th className="col-name">Name</th>
                        <th className="col-best">{scope === 'stash' ? 'Closest you own' : `Closest ${compareBrand.name}`}</th>
                        <th className="col-similar">{scope === 'stash' ? 'Also in your stash' : `Similar ${brand.name}`}</th>
                        <th className="col-actions"><span className="visually-hidden">Actions</span></th>
                    </tr>
                </thead>
                {rows.slice(0, visibleCount).map(thread => (
                    <ThreadRow
                        key={thread.key}
                        thread={thread}
                        brand={brand}
                        similarPool={similarPool}
                        bestPool={bestPool}
                        targeted={thread.code === targetCode}
                    />
                ))}
            </table>
            {rows.length === 0 && <p className="page-message">No {brand.name} colors match “{query}”.</p>}
        </div>
    );
};

interface ThreadRowProps {
    thread: Thread;
    brand: Brand;
    similarPool: readonly Thread[];
    bestPool: readonly Thread[];
    targeted: boolean;
}

const ThreadRow = memo(({ thread, brand, similarPool, bestPool, targeted }: ThreadRowProps) => {
    const [expanded, setExpanded] = useState(false);
    const similar = nearestInPool(thread, similarPool, SIMILAR_COUNT);
    const best = nearestInPool(thread, bestPool, 1)[0];
    const toggle = () => setExpanded(value => !value);

    return (
        <tbody className={`${expanded ? 'expanded' : ''} ${targeted ? 'targeted' : ''}`}>
            <tr className="thread-row" id={thread.code} onClick={toggle}>
                <td className="col-expand">
                    <button
                        type="button"
                        className="icon-btn expand"
                        aria-expanded={expanded}
                        aria-label={`${expanded ? 'Hide' : 'Show'} details for ${brand.name} ${thread.code}`}
                        onClick={event => {
                            event.stopPropagation();
                            toggle();
                        }}
                    >
                        <ChevronRight size={16} />
                    </button>
                </td>
                <td className="col-swatch"><Swatch thread={thread} width="100%" height={26} title={`${thread.name} (#${thread.hex})`} /></td>
                <td className="col-code"><span className="code">{thread.code}</span><span className="mobile-name">{thread.name}</span></td>
                <td className="col-name">{thread.name}</td>
                <td className="col-best">
                    {best && (
                        <span className="row-gap" style={{ flexWrap: 'nowrap' }}>
                            <Link
                                to={threadHref(best.thread)}
                                className="swatch-group"
                                onClick={event => event.stopPropagation()}
                                title={`${thread.code} | ${getBrand(best.thread.brandId)?.shortName} ${best.thread.code} — ${best.thread.name}`}
                            >
                                <Swatch thread={thread} width={26} height={26} />
                                <Swatch thread={best.thread} width={26} height={26} />
                            </Link>
                            <ThreadRef thread={best.thread} showBrand={best.thread.brandId !== brand.id} swatch={false} />
                            <DeltaChip deltaE={best.deltaE} compact />
                        </span>
                    )}
                </td>
                <td className="col-similar">
                    <span className="swatch-group">
                        {similar.map(match => (
                            <Link
                                key={match.thread.key}
                                to={threadHref(match.thread)}
                                onClick={event => event.stopPropagation()}
                                title={`${getBrand(match.thread.brandId)?.shortName} ${match.thread.code} — ${match.thread.name} (Δ${match.deltaE.toFixed(1)})`}
                            >
                                <Swatch thread={match.thread} width={26} height={26} />
                            </Link>
                        ))}
                    </span>
                </td>
                <td className="col-actions"><ThreadActions thread={thread} /></td>
            </tr>
            {expanded && (
                <tr>
                    <td colSpan={7} className="detail-cell">
                        <ThreadDetail thread={thread} brand={brand} />
                    </td>
                </tr>
            )}
        </tbody>
    );
});

const MATCH_COUNT = 5;

const ThreadDetail = ({ thread, brand }: { thread: Thread; brand: Brand }) => {
    const catalog = useCatalog();
    const { matchScope } = useSettings();
    const stashThreads = useStashThreads();

    const groups: MatchGroup[] = [
        ...(matchScope === 'stash' ? [{ title: 'Your stash', matches: nearestInPool(thread, stashThreads, MATCH_COUNT), empty: 'Stash is empty', showBrand: true }] : []),
        { title: `Similar ${brand.shortName}`, matches: nearestInPool(thread, catalog.threadsByBrand[brand.id], MATCH_COUNT) },
        ...BRANDS.filter(other => other.id !== brand.id).map(other => ({
            title: other.shortName,
            matches: nearestInPool(thread, catalog.threadsByBrand[other.id], MATCH_COUNT),
        })),
    ];

    return (
        <div className="thread-detail">
            <ThreadMatrix
                thread={thread}
                groups={groups}
                details={(
                    <>
                        <span className="thread-matrix-code code">{thread.code}</span>
                        <span className="thread-matrix-name">{thread.name}</span>
                        <span className="thread-matrix-meta">{brand.name}{thread.type !== 'solid' ? ` · ${thread.type}` : ''}</span>
                        <span className="thread-matrix-meta mono">#{thread.hex}</span>
                        <span className="thread-matrix-actions"><ThreadActions thread={thread} /></span>
                        <BuyLinks thread={thread} placement="row" compact />
                    </>
                )}
            />
        </div>
    );
};