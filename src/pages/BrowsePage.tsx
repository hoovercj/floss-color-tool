import { ArrowLeftRight, ChevronRight, Search } from 'lucide-react';
import { memo, useDeferredValue, useMemo, useOptimistic, useRef, useState, useTransition } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { BrandSelect } from '../components/BrandSelect';
import { BuyLinks } from '../components/BuyLinks';
import { DeltaChip } from '../components/DeltaChip';
import { nearestInPool, useFavoriteThreads, useProgressiveCount, useScrollToHash, useStashThreads, useToolbarHeight } from '../components/hooks';
import { Swatch } from '../components/Swatch';
import { ThreadActions } from '../components/ThreadActions';
import { describeThread, ThreadMatrix, type MatchGroup } from '../components/ThreadMatrix';
import { ThreadRef, threadHref } from '../components/ThreadRef';
import { BRANDS, getBrand } from '../data/brands';
import { useCatalog } from '../data/catalog-context';
import type { Brand, Thread } from '../models/thread';
import { matchLabel } from '../lib/matching';
import { useBrandPrefs } from '../state/brand-prefs';
import { updateSettings, useFavorites, useSettings, useStash, type MatchScope } from '../state/user-data';

type RowFilter = 'all' | 'owned' | 'favorites';

const SIMILAR_COUNT = 5;

export const BrowseRoute = () => {
    const { brandId } = useParams<{ brandId?: string }>();
    return <BrowsePage brand={getBrand(brandId) ?? BRANDS[0]} />;
};

const BrowsePage = ({ brand }: { brand: Brand }) => {
    const catalog = useCatalog();
    const settings = useSettings();
    const stash = useStash();
    const favorites = useFavorites();
    const stashThreads = useStashThreads();
    const favoriteThreads = useFavoriteThreads();
    const { hash } = useLocation();
    const navigate = useNavigate();
    const { compareBrandId, setCompareBrand } = useBrandPrefs(brand.id);

    const [query, setQuery] = useState('');
    const [rowFilter, setRowFilter] = useState<RowFilter>('all');
    // Start each brand with an empty search.
    const [queryBrand, setQueryBrand] = useState(brand.id);
    if (queryBrand !== brand.id) {
        setQueryBrand(brand.id);
        setQuery('');
    }
    const deferredQuery = useDeferredValue(query.trim().toLowerCase());
    const toolbarRef = useRef<HTMLDivElement>(null);
    useToolbarHeight(toolbarRef);

    const scope = settings.matchScope;

    // Brand changes render a whole new table; show the new selection immediately and dim the table meanwhile.
    const [switching, startSwitch] = useTransition();
    const [shownBrandId, setShownBrandId] = useOptimistic(brand.id);
    const [shownCompareId, setShownCompareId] = useOptimistic(compareBrandId);
    const compareBrand = getBrand(compareBrandId) ?? BRANDS[0];

    const browseBrand = (nextId: string) => startSwitch(() => {
        setShownBrandId(nextId);
        if (nextId === compareBrand.id) {
            setShownCompareId(brand.id);
            setCompareBrand(brand.id);
        }
        navigate(`/${nextId}`);
    });
    const swapBrands = () => startSwitch(() => {
        setShownBrandId(compareBrand.id);
        setShownCompareId(brand.id);
        setCompareBrand(brand.id);
        navigate(`/${compareBrand.id}`);
    });
    const changeCompareBrand = (nextId: string) => startSwitch(() => {
        setShownCompareId(nextId);
        setCompareBrand(nextId);
    });

    const threads = catalog.threadsByBrand[brand.id];
    const personalPool = scope === 'stash' ? stashThreads : scope === 'favorites' ? favoriteThreads : undefined;
    const similarPool = personalPool ?? threads;
    const bestPool = personalPool ?? catalog.threadsByBrand[compareBrand.id];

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

    const setScope = (matchScope: MatchScope) => updateSettings({ matchScope });

    return (
        <div className="page">
            <div className="toolbar" ref={toolbarRef}>
                <div className="brand-pair" role="group" aria-label="Brands to compare">
                    <BrandSelect value={shownBrandId} onChange={browseBrand} aria-label="Browse brand" />
                    <button
                        type="button"
                        className="icon-btn"
                        onClick={swapBrands}
                        aria-label={`Swap: browse ${compareBrand.name} and compare with ${brand.name}`}
                        title="Swap brands"
                    >
                        <ArrowLeftRight size={16} />
                    </button>
                    <BrandSelect value={shownCompareId} onChange={changeCompareBrand} exclude={[shownBrandId]} aria-label="Compare with brand" />
                </div>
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
                <p className="view-sentence">
                    <span className="view-clause">
                        <label htmlFor="row-filter">Show</label>
                        <select id="row-filter" className="select select-inline" value={rowFilter} onChange={event => setRowFilter(event.target.value as RowFilter)}>
                            <option value="all">all</option>
                            <option value="owned">owned</option>
                            <option value="favorites">favorite</option>
                        </select>
                        <span>colors.</span>
                    </span>
                    <span className="view-clause">
                        <label htmlFor="match-scope">Match from</label>
                        <select id="match-scope" className="select select-inline" value={scope} onChange={event => setScope(event.target.value as MatchScope)}>
                            <option value="all">all</option>
                            <option value="stash">owned</option>
                            <option value="favorites">favorite</option>
                        </select>
                        <span>colors.</span>
                    </span>
                </p>
            </div>

            {(['stash', 'favorites'] as const).map(list => {
                const shown = rowFilter === (list === 'stash' ? 'owned' : 'favorites');
                const matched = scope === list;
                const empty = (list === 'stash' ? stashThreads : favoriteThreads).length === 0;
                if (!empty || (!shown && !matched)) {
                    return null;
                }
                const purpose = shown && matched ? 'show or match against' : shown ? 'show' : 'match against';
                return (
                    <p key={list} className="notice" role="status">
                        <span>
                            {list === 'stash'
                                ? <>Your stash is empty, so there's nothing to {purpose} yet. Add colors you own with the package button on any row, or paste a list on the <Link to="/stash">My stash</Link> page.</>
                                : <>You have no favorites yet, so there's nothing to {purpose}. Add some with the star button on any row.</>}
                        </span>
                    </p>
                );
            })}

            <table className="thread-table" aria-busy={switching} data-switching={switching || undefined}>
                <caption className="visually-hidden">{brand.name} colors with their closest matches</caption>
                <thead>
                    <tr>
                        <th className="col-expand"><span className="visually-hidden">Details</span></th>
                        {/* Spans swatch, number and name; on narrow screens the name column is hidden, so it spans two. */}
                        <th colSpan={3} className="th-wide">{brand.name} color</th>
                        <th colSpan={2} className="th-narrow">{brand.name} color</th>
                        <th className="col-best">{scope === 'stash' ? 'Closest you own' : scope === 'favorites' ? 'Closest favorite' : `Closest ${compareBrand.name}`}</th>
                        <th className="col-similar">{scope === 'stash' ? 'Also in your stash' : scope === 'favorites' ? 'Also in your favorites' : `Similar ${brand.name}`}</th>
                        <th className="col-actions"><span className="visually-hidden">Actions</span></th>
                    </tr>
                </thead>
                {/* Keyed per brand so progressive rendering starts over instead of rendering every row at once. */}
                <ThreadRows key={brand.id} rows={rows} brand={brand} similarPool={similarPool} bestPool={bestPool} targetCode={targetCode} />
            </table>
            {rows.length === 0 && (deferredQuery
                ? <p className="page-message">No {brand.name} colors match “{query}”.</p>
                : rowFilter === 'owned' && stashThreads.length > 0
                    ? <p className="page-message">None of the colors you own are {brand.name} colors.</p>
                    : rowFilter === 'favorites' && favoriteThreads.length > 0
                        ? <p className="page-message">None of your favorites are {brand.name} colors.</p>
                        : null)}
        </div>
    );
};

interface ThreadRowsProps {
    rows: Thread[];
    brand: Brand;
    similarPool: readonly Thread[];
    bestPool: readonly Thread[];
    targetCode: string | undefined;
}

const ThreadRows = ({ rows, brand, similarPool, bestPool, targetCode }: ThreadRowsProps) => {
    const targetIndex = targetCode ? rows.findIndex(thread => thread.code === targetCode) : -1;
    const visibleCount = useProgressiveCount(rows.length, targetIndex + 20);
    useScrollToHash(visibleCount > targetIndex);

    return (
        <>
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
        </>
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
                <td className="col-swatch"><Swatch thread={thread} width="100%" height={26} title={`${thread.name || thread.code} (#${thread.hex})`} /></td>
                <td className="col-code"><span className="code">{thread.code}</span><span className="mobile-name">{thread.name}</span></td>
                <td className="col-name">{thread.name}</td>
                <td className="col-best">
                    {best && (
                        <span className="row-gap" style={{ flexWrap: 'nowrap' }}>
                            <Link
                                to={threadHref(best.thread)}
                                className="swatch-group"
                                onClick={event => event.stopPropagation()}
                                title={`${thread.code} | ${describeThread(best.thread)}`}
                            >
                                <Swatch thread={thread} width={26} height={26} />
                                <Swatch thread={best.thread} width={26} height={26} />
                            </Link>
                            <ThreadRef thread={best.thread} showBrand={best.thread.brandId !== brand.id} swatch={false} />
                            <DeltaChip deltaE={best.deltaE} />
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
                                title={`${describeThread(match.thread)} (${matchLabel(match.deltaE)})`}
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
    const favoriteThreads = useFavoriteThreads();
    const { detailBrandIds, detailBrandsCustomized, addDetailBrand, removeDetailBrand, resetDetailBrands } = useBrandPrefs(brand.id);

    const groups: MatchGroup[] = [
        ...(matchScope === 'stash'
            ? [{ id: 'stash', title: 'Your stash', matches: nearestInPool(thread, stashThreads, MATCH_COUNT), empty: 'Stash is empty', showBrand: true }]
            : matchScope === 'favorites'
                ? [{ id: 'favorites', title: 'Your favorites', matches: nearestInPool(thread, favoriteThreads, MATCH_COUNT), empty: 'No favorites yet', showBrand: true }]
                : []),
        { id: brand.id, title: `Similar ${brand.shortName}`, matches: nearestInPool(thread, catalog.threadsByBrand[brand.id], MATCH_COUNT) },
        ...detailBrandIds.map(id => {
            const other = getBrand(id)!;
            return {
                id,
                title: other.shortName,
                matches: nearestInPool(thread, catalog.threadsByBrand[id], MATCH_COUNT),
                onRemove: () => removeDetailBrand(id),
            };
        }),
    ];

    return (
        <div className="thread-detail">
            <ThreadMatrix
                thread={thread}
                groups={groups}
                onAdd={addDetailBrand}
                onReset={resetDetailBrands}
                canReset={detailBrandsCustomized}
                excludeFromAdd={[brand.id, ...detailBrandIds]}
                details={(
                    <>
                        <span className="thread-matrix-code code">{thread.code}</span>
                        {thread.name && <span className="thread-matrix-name">{thread.name}</span>}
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