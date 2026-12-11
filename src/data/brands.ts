import type { Brand, BrandGroup } from '../models/thread';

const LEGACY_SOURCE = {
    description: 'Screen approximations bundled with Floss Color Tool since 2021 (original source undocumented). Not measured from physical skeins.',
    license: 'Color names and numbers are trademarks/identifiers of their manufacturer; hex values are approximations.',
};

// Imported 2026-12 from community repositories whose values are identical to stitchmate.app's thread charts.
const stitchmateLineage = (file: string, repo = 'Brankovanov/stashly') => ({
    description: `Screen approximations from ${repo} (${file}); the values originate from stitchmate.app's thread color charts. Not measured from physical skeins.`,
    url: `https://github.com/${repo}`,
    license: 'No license stated by the repository; stitchmate.app claims its thread databases as its own.',
});

/**
 * Registry of supported brands. To add a brand, add an entry here and a matching
 * `threads/<id>.csv` file with `code,name,hex[,type]` columns. Variegated threads list
 * multiple hex stops separated by `|`.
 */
export const BRANDS: Brand[] = [
    { id: 'dmc', name: 'DMC', shortName: 'DMC', manufacturer: 'DMC', group: 'Stranded cotton', defaultType: 'solid', source: LEGACY_SOURCE },
    {
        id: 'anchor', name: 'Anchor', shortName: 'Anchor', manufacturer: 'Coats', group: 'Stranded cotton', defaultType: 'solid',
        source: stitchmateLineage('Anchor_color_chart.json'),
    },
    {
        id: 'madeira', name: 'Madeira', shortName: 'Madeira', manufacturer: 'Madeira', group: 'Stranded cotton', defaultType: 'solid',
        source: stitchmateLineage('Madeira_color_chart.json'),
    },
    {
        id: 'cosmo', name: 'Cosmo', shortName: 'Cosmo', manufacturer: 'Lecien', group: 'Stranded cotton', defaultType: 'solid',
        aliases: ['Lecien'], source: stitchmateLineage('Cosmo_color_chart.json'),
    },
    {
        id: 'sullivans', name: 'Sullivans', shortName: 'Sullivans', manufacturer: 'Sullivans', group: 'Stranded cotton', defaultType: 'solid',
        source: stitchmateLineage('Sullivans_color_chart.json'),
    },
    {
        id: 'presencia', name: 'Presencia', shortName: 'Presencia', manufacturer: 'Presencia', group: 'Stranded cotton', defaultType: 'solid',
        aliases: ['Finca'], source: stitchmateLineage('Presencia_Finca_color_chart.json'),
    },
    {
        id: 'jp-coats', name: 'J&P Coats', shortName: 'J&P Coats', manufacturer: 'Coats', group: 'Stranded cotton', defaultType: 'solid',
        aliases: ['JP Coats', 'J&P', 'JPC'], source: stitchmateLineage('jp_coats_floss.json', 'ianfhunter/pincushion'),
    },
    {
        id: 'weeks-dye-works', name: 'Weeks Dye Works', shortName: 'Weeks', manufacturer: 'Weeks Dye Works', group: 'Hand-dyed', defaultType: 'variegated',
        aliases: ['WDW'], source: stitchmateLineage('Weeks_Dye_Works_color_chart.json'),
    },
    {
        id: 'classic-colorworks', name: 'Classic Colorworks', shortName: 'CCW', manufacturer: 'Classic Colorworks', group: 'Hand-dyed', defaultType: 'variegated',
        aliases: ['CC'], source: stitchmateLineage('Classic_Colorworks_color_chart.json'),
    },
    {
        id: 'the-gentle-art', name: 'The Gentle Art', shortName: 'Gentle Art', manufacturer: 'The Gentle Art', group: 'Hand-dyed', defaultType: 'variegated',
        aliases: ['GAST', 'TGA'], source: stitchmateLineage('The_Gentle_Art_color_chart.json'),
    },
    {
        id: 'dmc-light-effects', name: 'DMC Light Effects', shortName: 'DMC LE', manufacturer: 'DMC', group: 'Specialty', defaultType: 'metallic',
        aliases: ['Light Effects'], source: LEGACY_SOURCE,
    },
    {
        id: 'kreinik', name: 'Kreinik', shortName: 'Kreinik', manufacturer: 'Kreinik', group: 'Specialty', defaultType: 'metallic',
        source: stitchmateLineage('Kreinik_metallic_thread_color_chart.json'),
    },
];

export const BRAND_GROUPS: BrandGroup[] = ['Stranded cotton', 'Hand-dyed', 'Specialty'];

export const getBrand = (id: unknown): Brand | undefined =>
    typeof id === 'string' ? BRANDS.find(brand => brand.id === id.toLowerCase()) : undefined;
