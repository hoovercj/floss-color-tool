import type { RegionId } from './state/user-data';

/**
 * Site-wide configuration. Affiliate links and support buttons only appear once their IDs are filled in,
 * so the site works (and stays honest) before any programs are approved.
 */
export const SITE_CONFIG = {
    repoUrl: 'https://github.com/hoovercj/floss-color-tool',
    /** Shown on the About page for color corrections, requests and takedown requests. */
    contactEmail: 'floss@codyhoover.com',

    support: {
        /** e.g. 'https://ko-fi.com/yourname' — use Ko-fi's "Free" plan (0% fee on tips). */
        kofiUrl: 'https://ko-fi.com/codyh',
        /** e.g. 'https://github.com/sponsors/yourname' */
        githubSponsorsUrl: '',
    },

    affiliates: {
        /**
         * Amazon Associates tracking IDs per storefront. Use a different tracking ID per placement
         * (`row`, `shopping-list`, ...) to see which placements convert without any on-site analytics.
         * Placements without their own ID fall back to `default`.
         */
        amazon: {
            us: { default: '' },
            ca: { default: '' },
            uk: { default: '' },
            de: { default: '' },
        } as Record<RegionId, Partial<Record<Placement | 'default', string>>>,

        /** DMC's US affiliate program runs on Awin (US-based affiliates, US store only). */
        awin: {
            publisherId: '',
            dmcUsMerchantId: '',
        },
    },
};

export type Placement = 'row' | 'compare' | 'palette' | 'shopping-list';
