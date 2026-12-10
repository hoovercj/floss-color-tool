import { useSyncExternalStore } from 'react';

/**
 * All user data (stash, favorites, palettes, settings) lives only in this browser.
 * Each store is persisted to localStorage under a versioned envelope so the shape can evolve
 * via `migrate`. The data is small (a few thousand entries at most), so localStorage is a
 * better fit than IndexedDB; swap the backend here if that ever changes.
 */

const STORAGE_PREFIX = 'floss-color-tool:';

interface Envelope<T> {
    version: number;
    data: T;
}

export interface PersistentStoreOptions<T> {
    key: string;
    version: number;
    defaultValue: T;
    /** Upgrades data saved by an older version. Return undefined to discard it. */
    migrate?: (data: unknown, fromVersion: number) => T | undefined;
}

export interface PersistentStore<T> {
    get: () => T;
    set: (next: T | ((previous: T) => T)) => void;
    subscribe: (listener: () => void) => () => void;
    reset: () => void;
    storageKey: string;
}

const safeStorage = (): Storage | undefined => {
    try {
        return typeof window !== 'undefined' ? window.localStorage : undefined;
    } catch {
        return undefined;
    }
};

export const createPersistentStore = <T>(options: PersistentStoreOptions<T>): PersistentStore<T> => {
    const { key, version, defaultValue, migrate } = options;
    const storageKey = STORAGE_PREFIX + key;
    const listeners = new Set<() => void>();

    const read = (): T => {
        const raw = safeStorage()?.getItem(storageKey);
        if (!raw) {
            return defaultValue;
        }
        try {
            const envelope = JSON.parse(raw) as Envelope<unknown>;
            if (envelope.version === version) {
                return envelope.data as T;
            }
            return migrate?.(envelope.data, envelope.version) ?? defaultValue;
        } catch {
            return defaultValue;
        }
    };

    let value = read();

    const notify = () => listeners.forEach(listener => listener());

    const set: PersistentStore<T>['set'] = next => {
        value = typeof next === 'function' ? (next as (previous: T) => T)(value) : next;
        try {
            safeStorage()?.setItem(storageKey, JSON.stringify({ version, data: value } satisfies Envelope<T>));
        } catch {
            // Storage can be full or blocked (private mode); keep working in memory.
        }
        notify();
    };

    if (typeof window !== 'undefined') {
        // Keep multiple open tabs in sync.
        window.addEventListener('storage', event => {
            if (event.key === storageKey) {
                value = read();
                notify();
            }
        });
    }

    return {
        get: () => value,
        set,
        subscribe: listener => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        reset: () => set(defaultValue),
        storageKey,
    };
};

export const useStore = <T>(store: PersistentStore<T>): T =>
    useSyncExternalStore(store.subscribe, store.get, store.get);

/**
 * Asks the browser not to evict our data under storage pressure. Browsers may still clear it
 * (e.g. Safari after 7 days without a visit), which is why export/import is offered.
 */
export const requestPersistentStorage = async (): Promise<boolean> => {
    try {
        if (navigator.storage?.persisted && await navigator.storage.persisted()) {
            return true;
        }
        return (await navigator.storage?.persist?.()) ?? false;
    } catch {
        return false;
    }
};
