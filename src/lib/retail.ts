import { SITE_CONFIG, type Placement } from '../config';
import amazonAsins from '../data/retail/amazon-asins.json';
import type { Brand, Thread } from '../models/thread';
import type { RegionId } from '../state/user-data';

export interface RetailLink {
    retailerId: string;
    label: string;
    url: string;
    /** True when the link earns a commission and must be labelled as such. */
    affiliate: true;
}

export const REGIONS: Record<RegionId, { label: string; amazonDomain: string }> = {
    us: { label: 'United States', amazonDomain: 'www.amazon.com' },
    ca: { label: 'Canada', amazonDomain: 'www.amazon.ca' },
    uk: { label: 'United Kingdom', amazonDomain: 'www.amazon.co.uk' },
    de: { label: 'Europe (Amazon.de)', amazonDomain: 'www.amazon.de' },
};

type AsinMap = Partial<Record<RegionId, Record<string, string>>>;
const ASINS = amazonAsins as AsinMap;

export const amazonTag = (region: RegionId, placement: Placement, config = SITE_CONFIG): string | undefined => {
    const tags = config.affiliates.amazon[region];
    return tags?.[placement] || tags?.default || undefined;
};

export const searchQuery = (thread: Thread, brand: Brand): string => `${brand.name} ${thread.code} embroidery floss`;

const amazonProductUrl = (domain: string, asin: string, tag: string) =>
    `https://${domain}/dp/${encodeURIComponent(asin)}?tag=${encodeURIComponent(tag)}`;

const amazonSearchUrl = (domain: string, query: string, tag: string) =>
    `https://${domain}/s?k=${encodeURIComponent(query)}&tag=${encodeURIComponent(tag)}`;

const awinDeepLink = (merchantId: string, publisherId: string, url: string) =>
    `https://www.awin1.com/cread.php?awinmid=${encodeURIComponent(merchantId)}&awinaffid=${encodeURIComponent(publisherId)}&ued=${encodeURIComponent(url)}`;

/** Affiliate "buy" links for a thread in the shopper's region. Never includes any user data. */
export const getBuyLinks = (thread: Thread, brand: Brand, region: RegionId, placement: Placement, config = SITE_CONFIG): RetailLink[] => {
    const links: RetailLink[] = [];

    const tag = amazonTag(region, placement, config);
    if (tag) {
        const { amazonDomain } = REGIONS[region];
        const asin = ASINS[region]?.[thread.key];
        links.push({
            retailerId: `amazon-${region}`,
            label: amazonDomain.replace(/^www\./, '').replace(/^amazon/, 'Amazon'),
            url: asin ? amazonProductUrl(amazonDomain, asin, tag) : amazonSearchUrl(amazonDomain, searchQuery(thread, brand), tag),
            affiliate: true,
        });
    }

    const { publisherId, dmcUsMerchantId } = config.affiliates.awin;
    if (region === 'us' && brand.manufacturer === 'DMC' && publisherId && dmcUsMerchantId) {
        const target = `https://www.dmc.com/US/en/search?q=${encodeURIComponent(thread.code)}`;
        links.push({ retailerId: 'dmc-us', label: 'DMC.com', url: awinDeepLink(dmcUsMerchantId, publisherId, target), affiliate: true });
    }

    return links;
};

export interface CartLink {
    url: string;
    /** Items that could not be added because no product ID is known for them. */
    missing: Thread[];
}

/** Builds a single Amazon "add to cart" link for every item that has a known ASIN in the region. */
export const getAmazonCartLink = (
    items: { thread: Thread; qty: number }[],
    region: RegionId,
    placement: Placement,
    config = SITE_CONFIG,
): CartLink | undefined => {
    const tag = amazonTag(region, placement, config);
    if (!tag) {
        return undefined;
    }
    const params = new URLSearchParams({ AssociateTag: tag });
    const missing: Thread[] = [];
    let index = 1;
    for (const { thread, qty } of items) {
        const asin = ASINS[region]?.[thread.key];
        if (!asin) {
            missing.push(thread);
            continue;
        }
        params.set(`ASIN.${index}`, asin);
        params.set(`Quantity.${index}`, String(qty));
        index++;
    }
    if (index === 1) {
        return undefined;
    }
    return { url: `https://${REGIONS[region].amazonDomain}/gp/aws/cart/add.html?${params}`, missing };
};

export const hasAmazonProgram = (config = SITE_CONFIG): boolean =>
    Object.values(config.affiliates.amazon).some(tags => Object.values(tags).some(Boolean));

export const hasAffiliatePrograms = (config = SITE_CONFIG): boolean =>
    hasAmazonProgram(config)
    || Boolean(config.affiliates.awin.publisherId && config.affiliates.awin.dmcUsMerchantId);
