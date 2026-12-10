import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { SITE_CONFIG } from '../config';
import { BRANDS } from '../data/brands';
import { useCatalog } from '../data/catalog-context';
import { hasAffiliatePrograms, hasAmazonProgram, REGIONS } from '../lib/retail';
import { updateSettings, useSettings, type RegionId } from '../state/user-data';

export const AboutPage = () => {
    const { hash } = useLocation();
    const { region } = useSettings();
    const catalog = useCatalog();
    const { kofiUrl, githubSponsorsUrl } = SITE_CONFIG.support;

    useEffect(() => {
        if (hash) {
            document.getElementById(hash.slice(1))?.scrollIntoView();
        }
    }, [hash]);

    return (
        <div className="page page-narrow prose">
            <h1>About Floss Color Tool</h1>
            <p>
                A free tool for cross-stitchers and embroiderers to find substitutes for a floss color, convert between brands,
                keep track of the floss you own, and work out what to buy for a pattern.
            </p>

            <h2>How matching works</h2>
            <p>
                Every thread has an approximate on-screen color. Matches are ranked by <strong>CIEDE2000 (ΔE)</strong>, the
                industry-standard measure of how different two colors look to the human eye:
            </p>
            <ul>
                <li><strong>Under 1.5</strong>: near-identical on screen</li>
                <li><strong>1.5–3</strong>: very close, a good substitute</li>
                <li><strong>3–6</strong>: close, noticeable side by side</li>
                <li><strong>6–10</strong>: similar color family</li>
                <li><strong>Over 10</strong>: clearly different</li>
            </ul>
            <p className="notice">
                Screen colors are approximations. Monitors, dye lots, sheen and lighting all change how floss looks, so check real skeins before committing to a large project.
            </p>

            <h2 id="privacy">Privacy</h2>
            <ul>
                <li>No ads, no tracking, no analytics, no cookies, no accounts.</li>
                <li>Your stash, favorites, palettes and settings are stored only in your browser (localStorage). They're never sent anywhere. Use <em>Back up</em> on the stash page to keep a copy.</li>
                <li>Images used in <em>From image</em> are processed on your device and never uploaded.</li>
                <li>
                    If you click a shop link, you leave this site. That shop (and, for affiliate links, the affiliate network) may set its own cookies under its own privacy policy.
                    Shop links only identify the product you clicked. Nothing about you, your stash or your palettes is included, with one exception: <em>Add to Amazon cart</em> on a
                    shopping list sends those items and quantities to Amazon, because that's how the cart gets filled.
                </li>
            </ul>

            <h2 id="disclosures">Affiliate disclosure</h2>
            <p>
                Links marked <em>Affiliate links*</em> are affiliate links: if you buy something after clicking one, this site may earn a small commission at no extra cost to you.
                {hasAmazonProgram() && ' As an Amazon Associate I earn from qualifying purchases.'}
                {' '}Matches are never influenced by affiliate relationships; colors are ranked the same way whether or not a shop link exists.
            </p>
            <p lang="de"><em>Werbung: Mit * gekennzeichnete Links sind Affiliate-Links. Bei einem Kauf erhalte ich ggf. eine Provision; für dich entstehen keine Mehrkosten.</em></p>
            {!hasAffiliatePrograms() && <p className="muted">No affiliate programs are active at the moment, so no shop links are shown.</p>}

            <h3>Shopping region</h3>
            <p>Shop links point to stores in your region. This is guessed from your browser language and stored only on this device.</p>
            <select className="select" value={region} onChange={event => updateSettings({ region: event.target.value as RegionId })} aria-label="Shopping region">
                {(Object.keys(REGIONS) as RegionId[]).map(id => <option key={id} value={id}>{REGIONS[id].label}</option>)}
            </select>

            {(kofiUrl || githubSponsorsUrl) && (
                <>
                    <h2 id="support">Support the tool</h2>
                    <p>This site is free and ad-free. If it saved you time, you can chip in to keep it running:</p>
                    <p className="row-gap">
                        {kofiUrl && <a className="btn btn-primary" href={kofiUrl} target="_blank" rel="noopener noreferrer">☕ Buy me a coffee on Ko-fi</a>}
                        {githubSponsorsUrl && <a className="btn" href={githubSponsorsUrl} target="_blank" rel="noopener noreferrer">Sponsor on GitHub</a>}
                    </p>
                </>
            )}

            <h2 id="data">Data sources</h2>
            <ul>
                {BRANDS.map(brand => (
                    <li key={brand.id}>
                        <strong>{brand.name}</strong> ({catalog.threadsByBrand[brand.id].length} colors): {brand.source.description}{' '}
                        {brand.source.url && <a href={brand.source.url} target="_blank" rel="noopener noreferrer">Source</a>}
                    </li>
                ))}
            </ul>
            <p>
                DMC, Anchor and other brand names are trademarks of their respective owners and are used only to identify their products.
                This site is not affiliated with or endorsed by any thread manufacturer.
                {SITE_CONFIG.contactEmail
                    ? <> Spotted a wrong color, or have a request? Email <a href={`mailto:${SITE_CONFIG.contactEmail}`}>{SITE_CONFIG.contactEmail}</a>.</>
                    : <> Spotted a wrong color? <a href={`${SITE_CONFIG.repoUrl}/issues`} target="_blank" rel="noopener noreferrer">Open an issue</a>.</>}
            </p>
        </div>
    );
};
