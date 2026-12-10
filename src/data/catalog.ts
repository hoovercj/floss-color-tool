import type { Thread } from '../Models/thread';
import { BRANDS, getBrand } from './brands';
import { parseThreadCsv } from './parse-threads';

const csvLoaders = import.meta.glob<string>('./threads/*.csv', { query: '?raw', import: 'default' });

const cache = new Map<string, Promise<Thread[]>>();

export const loadBrand = (brandId: string): Promise<Thread[]> => {
    const brand = getBrand(brandId);
    const loader = brand && csvLoaders[`./threads/${brand.id}.csv`];
    if (!brand || !loader) {
        return Promise.reject(new Error(`Unknown brand: ${brandId}`));
    }

    let threads = cache.get(brand.id);
    if (!threads) {
        threads = loader().then(csv => parseThreadCsv(csv, brand));
        threads.catch(() => cache.delete(brand.id));
        cache.set(brand.id, threads);
    }
    return threads;
};

export const loadAllBrands = async (): Promise<Record<string, Thread[]>> => {
    const entries = await Promise.all(BRANDS.map(async brand => [brand.id, await loadBrand(brand.id)] as const));
    return Object.fromEntries(entries);
};
