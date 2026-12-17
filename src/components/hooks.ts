import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useLocation } from 'react-router';
import { findNearest, type Match } from '../lib/matching';
import type { Thread } from '../models/thread';
import { useFavorites, useStash } from '../state/user-data';
import { useCatalog } from '../data/catalog-context';

const nearestCache = new WeakMap<readonly Thread[], Map<string, Match[]>>();

/** Cached nearest-neighbour lookup; `pool` must be a stable (memoized) array. */
export const nearestInPool = (thread: Thread, pool: readonly Thread[], count: number): Match[] => {
    let poolCache = nearestCache.get(pool);
    if (!poolCache) {
        poolCache = new Map();
        nearestCache.set(pool, poolCache);
    }
    const cacheKey = `${thread.key}|${count}`;
    let matches = poolCache.get(cacheKey);
    if (!matches) {
        matches = findNearest(thread.lab, pool, count, { exclude: [thread.key] });
        poolCache.set(cacheKey, matches);
    }
    return matches;
};

/** Threads currently in the user's stash, as a stable array. */
export const useStashThreads = (): Thread[] => {
    const stash = useStash();
    const { byKey } = useCatalog();
    return useMemo(
        () => Object.keys(stash).map(key => byKey.get(key)).filter((thread): thread is Thread => Boolean(thread)),
        [stash, byKey],
    );
};

/**
 * Renders long lists in slices so the first screen appears immediately.
 * Always includes `minimum` items (e.g. a deep-linked row further down the list).
 */
export const useProgressiveCount = (total: number, minimum = 0, initial = 30, step = 120): number => {
    const [count, setCount] = useState(Math.max(initial, minimum));

    useEffect(() => {
        setCount(current => Math.max(current, minimum));
    }, [minimum]);

    useEffect(() => {
        if (count >= total) {
            return;
        }
        const handle = requestAnimationFrame(() => setCount(current => Math.min(total, current + step)));
        return () => cancelAnimationFrame(handle);
    }, [count, total, step]);

    return Math.min(count, total);
};

/** Scrolls to the element whose id matches the URL hash once it has been rendered. */
export const useScrollToHash = (ready: boolean) => {
    const { hash, pathname } = useLocation();
    useEffect(() => {
        if (!ready || !hash) {
            return;
        }
        const element = document.getElementById(decodeURIComponent(hash.slice(1)));
        element?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, [hash, pathname, ready]);
};

/** Publishes the toolbar's height as a CSS variable so sticky table headers sit right below it. */
export const useToolbarHeight = (ref: RefObject<HTMLElement | null>) => {
    useLayoutEffect(() => {
        const element = ref.current;
        if (!element) {
            return;
        }
        const root = document.documentElement;
        const update = () => root.style.setProperty('--toolbar-height', `${element.offsetHeight}px`);
        update();
        const observer = new ResizeObserver(update);
        observer.observe(element);
        return () => {
            observer.disconnect();
            root.style.setProperty('--toolbar-height', '0px');
        };
    }, [ref]);
};

export const useCopyFeedback = () => {
    const [copied, setCopied] = useState(false);
    const timer = useRef<number>(undefined);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    const copy = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setCopied(false), 1800);
        } catch {
            window.prompt('Copy this:', text);
        }
    };
    return { copied, copy };
};

export const STASH_OPTION_ID = 'stash';

/** All threads from the selected brands, plus the stash when `STASH_OPTION_ID` is selected (no duplicates). */
export const useThreadPool = (selection: string[]): Thread[] => {
    const { threadsByBrand } = useCatalog();
    const stashThreads = useStashThreads();
    const key = selection.join();
    return useMemo(() => {
        const ids = key.split(',');
        const pool = ids.flatMap(id => threadsByBrand[id] ?? []);
        if (ids.includes(STASH_OPTION_ID)) {
            const inPool = new Set(pool.map(thread => thread.key));
            pool.push(...stashThreads.filter(thread => !inPool.has(thread.key)));
        }
        return pool;
    }, [key, threadsByBrand, stashThreads]);
};

/** Returns `value` once it has stopped changing for `delayMs`. */
export const useDebouncedValue = <T,>(value: T, delayMs: number): T => {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const timer = window.setTimeout(() => setDebounced(value), delayMs);
        return () => window.clearTimeout(timer);
    }, [value, delayMs]);
    return debounced;
};

/** Threads the user has marked as favorites, as a stable array. */
export const useFavoriteThreads = (): Thread[] => {
    const favorites = useFavorites();
    const { byKey } = useCatalog();
    return useMemo(
        () => favorites.map(key => byKey.get(key)).filter((thread): thread is Thread => Boolean(thread)),
        [favorites, byKey],
    );
};
