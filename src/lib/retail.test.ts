import { SITE_CONFIG } from '../config';
import { BRANDS } from '../data/brands';
import { hexToLab } from './color';
import { amazonTag, getAmazonCartLink, getBuyLinks } from './retail';
import type { Thread } from '../models/thread';

const dmc = BRANDS.find(brand => brand.id === 'dmc')!;
const thread: Thread = { key: 'dmc:310', brandId: 'dmc', code: '310', name: 'Black', hex: '000000', type: 'solid', lab: hexToLab('000000') };

const configWith = (overrides: { amazon?: Record<string, Record<string, string>>; awin?: { publisherId: string; dmcUsMerchantId: string } }) => ({
    ...SITE_CONFIG,
    affiliates: {
        amazon: { ...SITE_CONFIG.affiliates.amazon, ...overrides.amazon },
        awin: overrides.awin ?? SITE_CONFIG.affiliates.awin,
    },
}) as typeof SITE_CONFIG;

describe('retail links', () => {
    it('shows no links until an affiliate program is configured', () => {
        const empty = configWith({ amazon: { us: { default: '' } } });
        expect(getBuyLinks(thread, dmc, 'us', 'row', empty)).toEqual([]);
        expect(getAmazonCartLink([{ thread, qty: 1 }], 'us', 'shopping-list', empty)).toBeUndefined();
    });

    it('uses the regional Amazon store and the placement-specific tracking ID', () => {
        const config = configWith({ amazon: { uk: { default: 'site-21', row: 'site-row-21' } } });
        expect(amazonTag('uk', 'compare', config)).toBe('site-21');

        const [link] = getBuyLinks(thread, dmc, 'uk', 'row', config);
        const url = new URL(link.url);
        expect(url.hostname).toBe('www.amazon.co.uk');
        expect(url.searchParams.get('tag')).toBe('site-row-21');
        expect(url.pathname).toMatch(/^\/dp\/B0/);

        const unmapped: Thread = { ...thread, key: 'dmc:NOT-ON-AMAZON', code: 'NOT-ON-AMAZON' };
        const [search] = getBuyLinks(unmapped, dmc, 'uk', 'row', config);
        expect(new URL(search.url).searchParams.get('k')).toBe('DMC NOT-ON-AMAZON embroidery floss');
        expect(getBuyLinks(thread, dmc, 'us', 'row', config)).toEqual([]);
    });

    it('wraps DMC.com links with the Awin deep link for US shoppers only', () => {
        const config = configWith({ awin: { publisherId: '123', dmcUsMerchantId: '456' } });
        const [link] = getBuyLinks(thread, dmc, 'us', 'row', config);
        const url = new URL(link.url);
        expect(url.hostname).toBe('www.awin1.com');
        expect(url.searchParams.get('awinmid')).toBe('456');
        expect(url.searchParams.get('ued')).toBe('https://www.dmc.com/US/en/search?q=310');
        expect(getBuyLinks(thread, dmc, 'uk', 'row', config)).toEqual([]);
    });
});
