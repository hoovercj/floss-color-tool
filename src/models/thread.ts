import type { Lab } from '../lib/color';

export type ThreadType = 'solid' | 'variegated' | 'metallic';

export interface Thread {
    /** Globally unique key, `${brandId}:${code}` */
    key: string;
    brandId: string;
    code: string;
    name: string;
    /** Representative display color (the average for multi-color threads). */
    hex: string;
    /** Individual color stops for variegated/overdyed threads. */
    stops?: string[];
    type: ThreadType;
    lab: Lab;
}

export interface DataSource {
    description: string;
    url?: string;
    license: string;
}

export type BrandGroup = 'Stranded cotton' | 'Hand-dyed' | 'Specialty';

export interface Brand {
    /** URL-safe id; also used in routes (e.g. `/dmc`). */
    id: string;
    name: string;
    /** Short label used in dense UI, e.g. "DMC LE". */
    shortName: string;
    manufacturer: string;
    group: BrandGroup;
    defaultType: ThreadType;
    /** Extra names accepted when pasting palettes, e.g. "WDW". */
    aliases?: string[];
    source: DataSource;
}

export const threadKey = (brandId: string, code: string): string => `${brandId}:${code}`;

export const parseThreadKey = (key: string): { brandId: string; code: string } => {
    const index = key.indexOf(':');
    return { brandId: key.slice(0, index), code: key.slice(index + 1) };
};
