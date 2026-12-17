import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { DeltaChip } from '../components/DeltaChip';
import { KofiButton } from '../components/KofiButton';
import { SITE_CONFIG } from '../config';
import { MATCH_QUALITY_BANDS } from '../lib/matching';
import { hasAffiliatePrograms, hasAmazonProgram, REGIONS } from '../lib/retail';
import { updateSettings, useSettings, type RegionId } from '../state/user-data';

export const AboutPage = () => {
    const { hash } = useLocation();
    const { region } = useSettings();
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

            <h2 id="contact">Reach out and say hi!</h2>
            <p>
                I'm a real person behind this tool! Like you, I have too many projects, too large of a stash, and too little time for it all.
                But I always have time for people! Reach out to tell me how the tool has helped you in the past or how it could help you in
                the future, let me know if I have a color wrong, or just to say hi.
            </p>
            <p>
                {SITE_CONFIG.contactEmail && <>You can <a href={`mailto:${SITE_CONFIG.contactEmail}`}>email me</a> or, if you're a techy type, </>}
                <a href={`${SITE_CONFIG.repoUrl}/issues`} target="_blank" rel="noopener noreferrer">{SITE_CONFIG.contactEmail ? 'report an issue' : 'Report an issue'}</a>.
            </p>

            <h2>How matching works</h2>
            <p>
                Every thread has an approximate on-screen color. Matches are ranked by how different two colors look to the
                human eye (using the industry-standard CIEDE2000 formula), and each match is labelled:
            </p>
            <ul>
                {MATCH_QUALITY_BANDS.map(band => (
                    <li key={band.quality}><DeltaChip deltaE={band.below === Infinity ? 100 : band.below - 0.01} /> {band.description}</li>
                ))}
            </ul>
            <p className="notice">
                Screen colors are approximations. Monitors, dye lots, sheen and lighting all change how floss looks, so check real skeins before committing to a large project.
            </p>

            <h2 id="privacy">Privacy</h2>
            <ul>
                <li>No ads, no tracking, no analytics, no cookies, no accounts.</li>
                <li>Your stash, favorites, palettes and settings are stored only in your browser (localStorage). They're never sent anywhere. Use <em>Back up</em> on the stash page to keep a copy.</li>
                <li>Images used in <em>From image</em> are processed on your device and never uploaded.</li>
                {hasAffiliatePrograms() && (
                    <li>
                        If you click a shop link, you leave this site. That shop (and, for affiliate links, the affiliate network) may set its own cookies under its own privacy policy.
                        Shop links only identify the product you clicked. Nothing about you, your stash or your palettes is included
                        {hasAmazonProgram()
                            ? <>, with one exception: <em>Add to Amazon cart</em> on a shopping list sends those items and quantities to Amazon, because that's how the cart gets filled.</>
                            : '.'}
                    </li>
                )}
            </ul>

            {hasAffiliatePrograms() && (
                <>
                    <h2 id="disclosures">Affiliate disclosure</h2>
                    <p>
                        Links marked <em>Affiliate links*</em> are affiliate links: if you buy something after clicking one, this site may earn a small commission at no extra cost to you.
                        {hasAmazonProgram() && ' As an Amazon Associate I earn from qualifying purchases.'}
                        {' '}Matches are never influenced by affiliate relationships; colors are ranked the same way whether or not a shop link exists.
                    </p>
                    <p lang="de"><em>Werbung: Mit * gekennzeichnete Links sind Affiliate-Links. Bei einem Kauf erhalte ich ggf. eine Provision; für dich entstehen keine Mehrkosten.</em></p>

                    <h3>Shopping region</h3>
                    <p>Shop links point to stores in your region. This is guessed from your browser language and stored only on this device.</p>
                    <select className="select" value={region} onChange={event => updateSettings({ region: event.target.value as RegionId })} aria-label="Shopping region">
                        {(Object.keys(REGIONS) as RegionId[]).map(id => <option key={id} value={id}>{REGIONS[id].label}</option>)}
                    </select>
                </>
            )}

            {(kofiUrl || githubSponsorsUrl) && (
                <>
                    <h2 id="support">Support the tool</h2>
                    <p>This site is free and ad-free. If it saved you time, you can chip in to keep it running:</p>
                    <p className="row-gap">
                        {kofiUrl && <KofiButton />}
                        {githubSponsorsUrl && <a className="btn" href={githubSponsorsUrl} target="_blank" rel="noopener noreferrer">Sponsor on GitHub</a>}
                    </p>
                </>
            )}

            <h2 id="source">Source</h2>
            <p>
                Floss Color Tool is open source. The code and color data are on{' '}
                <a href={SITE_CONFIG.repoUrl} target="_blank" rel="noopener noreferrer">GitHub</a>.
            </p>
            <p className="muted">Brand names are trademarks of their owners. This site is not affiliated with any manufacturer.</p>
        </div>
    );
};
