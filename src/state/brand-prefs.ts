import { getBrand } from '../data/brands';
import { updateSettings, useSettings } from './user-data';

const DETAIL_FALLBACK_ORDER = ['anchor', 'dmc', 'madeira', 'cosmo'];

/** The brand to compare against: the saved choice unless it is the brand being browsed. */
export const resolveCompareBrand = (sourceId: string, saved: unknown): string =>
    typeof saved === 'string' && saved !== sourceId && getBrand(saved) ? saved : sourceId === 'dmc' ? 'anchor' : 'dmc';

/** Until the user customizes the columns: the compare brand plus one more popular brand. */
export const defaultDetailBrands = (sourceId: string, compareId: string): string[] =>
    [compareId, DETAIL_FALLBACK_ORDER.find(id => id !== sourceId && id !== compareId)!];

export interface BrandPrefs {
    compareBrandId: string;
    /** Brand columns shown in the expanded row (never includes the browsed brand). */
    detailBrandIds: string[];
    /** True when the user has changed the expanded-row columns from the defaults. */
    detailBrandsCustomized: boolean;
    setCompareBrand: (brandId: string) => void;
    addDetailBrand: (brandId: string) => void;
    removeDetailBrand: (brandId: string) => void;
    resetDetailBrands: () => void;
}

export const useBrandPrefs = (sourceId: string): BrandPrefs => {
    const settings = useSettings();
    const compareBrandId = resolveCompareBrand(sourceId, settings.compareBrand);
    // Saved settings may come from an older version of the site, so validate their shape.
    const savedList = Array.isArray(settings.detailBrands) ? settings.detailBrands : defaultDetailBrands(sourceId, compareBrandId);
    // The saved list may include the browsed brand; it is hidden here but kept for when another brand is browsed.
    const saved = savedList.filter(id => typeof id === 'string' && getBrand(id));
    const detailBrandIds = saved.filter(id => id !== sourceId);
    const defaults = defaultDetailBrands(sourceId, compareBrandId);

    return {
        compareBrandId,
        detailBrandIds,
        detailBrandsCustomized: detailBrandIds.join() !== defaults.join(),
        setCompareBrand: brandId => updateSettings({ compareBrand: brandId }),
        addDetailBrand: brandId => updateSettings({ detailBrands: [...saved.filter(id => id !== brandId), brandId] }),
        removeDetailBrand: brandId => updateSettings({ detailBrands: saved.filter(id => id !== brandId) }),
        resetDetailBrands: () => updateSettings({ detailBrands: undefined }),
    };
};
