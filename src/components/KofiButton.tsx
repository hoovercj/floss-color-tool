import { SITE_CONFIG } from '../config';

/**
 * Ko-fi support button modelled on Ko-fi's own widget, but rendered locally (no Ko-fi script,
 * no web fonts) so visitors' browsers don't contact Ko-fi or Google until they click.
 */
export const KofiButton = ({ compact = false }: { compact?: boolean }) => {
    const { kofiUrl } = SITE_CONFIG.support;
    if (!kofiUrl) {
        return null;
    }
    return (
        <a
            className={`kofi-button ${compact ? 'kofi-button-compact' : ''}`}
            href={kofiUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Support Floss Color Tool on Ko-fi"
        >
            <img className="kofi-cup" src={`${import.meta.env.BASE_URL}ko-fi-cup.png`} alt="" width={22} height={18} />
            <span className="kofi-text">Buy me some floss</span>
        </a>
    );
};
