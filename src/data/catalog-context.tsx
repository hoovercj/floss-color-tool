import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Thread } from '../models/thread';
import { BRANDS } from './brands';
import { loadAllBrands } from './catalog';

export interface Catalog {
    threadsByBrand: Record<string, Thread[]>;
    byKey: Map<string, Thread>;
    all: Thread[];
    lookup: (brandId: string, code: string) => Thread | undefined;
}

const CatalogContext = createContext<Catalog | undefined>(undefined);

/** Codes are matched case-insensitively and without leading zeros ("0101" = "101"). */
const normalizeCode = (code: string): string => code.trim().toUpperCase().replace(/^0+(?=\w)/, '');

export const buildCatalog = (threadsByBrand: Record<string, Thread[]>): Catalog => {
    const byKey = new Map<string, Thread>();
    const byBrandCode = new Map<string, Thread>();
    const byBrandNormalizedCode = new Map<string, Thread>();
    const all: Thread[] = [];
    for (const brand of BRANDS) {
        for (const thread of threadsByBrand[brand.id] ?? []) {
            byKey.set(thread.key, thread);
            byBrandCode.set(`${thread.brandId}:${thread.code.toUpperCase()}`, thread);
            const normalizedKey = `${thread.brandId}:${normalizeCode(thread.code)}`;
            if (!byBrandNormalizedCode.has(normalizedKey)) {
                byBrandNormalizedCode.set(normalizedKey, thread);
            }
            all.push(thread);
        }
    }
    return {
        threadsByBrand,
        byKey,
        all,
        lookup: (brandId, code) => byBrandCode.get(`${brandId}:${code.trim().toUpperCase()}`)
            ?? byBrandNormalizedCode.get(`${brandId}:${normalizeCode(code)}`),
    };
};

export const CatalogProvider = ({ children, fallback }: { children: ReactNode; fallback: ReactNode }) => {
    const [threadsByBrand, setThreadsByBrand] = useState<Record<string, Thread[]>>();
    const [error, setError] = useState<Error>();

    useEffect(() => {
        loadAllBrands().then(setThreadsByBrand, setError);
    }, []);

    const catalog = useMemo(() => threadsByBrand && buildCatalog(threadsByBrand), [threadsByBrand]);

    if (error) {
        return <p role="alert" className="page-message">Couldn't load the thread colors. Please refresh the page.</p>;
    }
    if (!catalog) {
        return <>{fallback}</>;
    }
    return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
};

export const useCatalog = (): Catalog => {
    const catalog = useContext(CatalogContext);
    if (!catalog) {
        throw new Error('useCatalog must be used inside <CatalogProvider>');
    }
    return catalog;
};
