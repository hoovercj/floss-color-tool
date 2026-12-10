import type { Brand } from '../models/thread';

const LEGACY_SOURCE = {
    description: 'Screen approximations bundled with Floss Color Tool since 2018 (original source undocumented). Not measured from physical skeins.',
    license: 'Color names and numbers are trademarks/identifiers of their manufacturer; hex values are approximations.',
};

/**
 * Registry of supported brands. To add a brand, add an entry here and a matching
 * `threads/<id>.csv` file with `code,name,hex[,type]` columns. Variegated threads list
 * multiple hex stops separated by `|`.
 */
export const BRANDS: Brand[] = [
    {
        id: 'dmc',
        name: 'DMC',
        shortName: 'DMC',
        manufacturer: 'DMC',
        defaultType: 'solid',
        source: LEGACY_SOURCE,
    },
    {
        id: 'anchor',
        name: 'Anchor',
        shortName: 'Anchor',
        manufacturer: 'Coats',
        defaultType: 'solid',
        source: LEGACY_SOURCE,
    },
    {
        id: 'dmc-light-effects',
        name: 'DMC Light Effects',
        shortName: 'DMC LE',
        manufacturer: 'DMC',
        defaultType: 'metallic',
        source: LEGACY_SOURCE,
    },
];

export const getBrand = (id: string | undefined): Brand | undefined =>
    id ? BRANDS.find(brand => brand.id === id.toLowerCase()) : undefined;
