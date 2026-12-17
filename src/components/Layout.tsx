import { Scale, Image, Info, LayoutList, Monitor, Moon, Package, Palette, Sun } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { SITE_CONFIG } from '../config';
import { hasAffiliatePrograms } from '../lib/retail';
import { KofiButton } from './KofiButton';
import { BRANDS } from '../data/brands';
import { updateSettings, useCompare, useSettings, type ThemePreference } from '../state/user-data';

const THEME_ORDER: ThemePreference[] = ['system', 'light', 'dark'];
const THEME_ICONS = { system: Monitor, light: Sun, dark: Moon };

const useApplyTheme = () => {
    const { theme } = useSettings();
    useEffect(() => {
        if (theme === 'system') {
            delete document.documentElement.dataset.theme;
        } else {
            document.documentElement.dataset.theme = theme;
        }
    }, [theme]);
    return theme;
};

const LogoMark = () => (
    <svg className="logo-mark" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
);

const NavItem = ({ to, icon, label, badge, active }: { to: string; icon: ReactNode; label: string; badge?: number; active?: boolean }) => (
    <NavLink to={to} title={label} className={({ isActive }) => (active ?? isActive ? 'active' : undefined)}>
        {icon}
        <span className="nav-label">{label}</span>
        {badge ? <span className="nav-badge" aria-label={`${badge} items`}>{badge}</span> : null}
    </NavLink>
);

/**
 * How the header fits its width, tried in this order:
 * 1. everything on one line, menu with labels
 * 2. menu with labels on its own second line
 * 3. everything on one line, menu as icons only
 * 4. icon-only menu on its own second line
 * The support button and theme toggle always stay at the top right.
 */
type HeaderLayout = 'inline-labels' | 'wrap-labels' | 'inline-icons' | 'wrap-icons';

const HEADER_GAP = 16;

export const chooseLayout = (available: number, logo: number, navLabels: number, navIcons: number, actions: number): HeaderLayout => {
    const topRow = logo + actions + HEADER_GAP;
    if (topRow + navLabels + HEADER_GAP <= available) {
        return 'inline-labels';
    }
    if (navLabels <= available) {
        return 'wrap-labels';
    }
    if (topRow + navIcons + HEADER_GAP <= available) {
        return 'inline-icons';
    }
    return 'wrap-icons';
};

export const Header = () => {
    const theme = useApplyTheme();
    const compare = useCompare();
    const { pathname } = useLocation();
    const headerRef = useRef<HTMLElement>(null);
    const innerRef = useRef<HTMLDivElement>(null);
    const measureRef = useRef<HTMLDivElement>(null);
    const [layout, setLayout] = useState<HeaderLayout>('inline-labels');
    const [compactLogo, setCompactLogo] = useState(false);
    const browsing = pathname === '/' || BRANDS.some(brand => pathname.startsWith(`/${brand.id}`));
    const ThemeIcon = THEME_ICONS[theme];
    const nextTheme = THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length];

    // Sticky elements below the header need its real height, which changes when the menu wraps.
    useLayoutEffect(() => {
        const element = headerRef.current;
        if (!element) {
            return;
        }
        const update = () => document.documentElement.style.setProperty('--header-height', `${element.offsetHeight}px`);
        update();
        const observer = new ResizeObserver(update);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    // Pick the layout from the natural widths of hidden copies, so the choice never depends on the current layout.
    useLayoutEffect(() => {
        const inner = innerRef.current;
        const measure = measureRef.current;
        if (!inner || !measure) {
            return;
        }
        const width = (selector: string) => Math.ceil(measure.querySelector<HTMLElement>(selector)?.getBoundingClientRect().width ?? 0);
        const update = () => {
            const style = getComputedStyle(inner);
            const available = inner.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
            if (available <= 0) {
                // Not laid out (e.g. hidden or a test environment): keep the current layout.
                return;
            }
            const actions = width('[data-measure="actions"]');
            const fullLogo = width('[data-measure="logo"]');
            // On very narrow screens the logo drops its name before the support button would be squeezed.
            const compact = fullLogo + actions + HEADER_GAP > available;
            const logo = compact ? width('[data-measure="logo-mark"]') : fullLogo;
            const next = chooseLayout(available, logo, width('[data-measure="nav-labels"]'), width('[data-measure="nav-icons"]'), actions);
            setCompactLogo(current => (current === compact ? current : compact));
            setLayout(current => (current === next ? current : next));
        };
        update();
        const observer = new ResizeObserver(update);
        observer.observe(inner);
        observer.observe(measure);
        return () => observer.disconnect();
    }, []);

    const navItems = (
        <>
            <NavItem to="/" icon={<LayoutList size={16} />} label="Browse" active={browsing} />
            <NavItem to="/palette" icon={<Palette size={16} />} label="Palette" />
            <NavItem to="/stash" icon={<Package size={16} />} label="My stash" />
            <NavItem to="/compare" icon={<Scale size={16} />} label="Compare" badge={compare.length} />
            <NavItem to="/image" icon={<Image size={16} />} label="From image" />
            <NavItem to="/about" icon={<Info size={16} />} label="About" />
        </>
    );

    const actions = (
        <>
            <KofiButton compact />
            <button
                type="button"
                className="icon-btn"
                onClick={() => updateSettings({ theme: nextTheme })}
                aria-label={`Theme: ${theme}. Switch to ${nextTheme}.`}
                title={`Theme: ${theme}`}
            >
                <ThemeIcon size={17} />
            </button>
        </>
    );

    return (
        <header className="app-header" ref={headerRef} data-layout={layout}>
            <div className="app-header-inner" ref={innerRef}>
                <Link to="/" className="logo" aria-label="Floss Color Tool">
                    <LogoMark />
                    {!compactLogo && <span>Floss Color Tool</span>}
                </Link>
                <nav className="main-nav" aria-label="Main" data-labels={layout.endsWith('labels') ? 'shown' : 'hidden'}>
                    {navItems}
                </nav>
                <div className="header-actions">{actions}</div>
            </div>
            <div className="header-measure" ref={measureRef} aria-hidden="true" inert>
                <span className="logo" data-measure="logo"><LogoMark /><span>Floss Color Tool</span></span>
                <span className="logo" data-measure="logo-mark"><LogoMark /></span>
                <nav className="main-nav" data-labels="shown" data-measure="nav-labels">{navItems}</nav>
                <nav className="main-nav" data-labels="hidden" data-measure="nav-icons">{navItems}</nav>
                <div className="header-actions" data-measure="actions">{actions}</div>
            </div>
        </header>
    );
};
export const Footer = () => {
    const { kofiUrl, githubSponsorsUrl } = SITE_CONFIG.support;
    return (
        <footer className="app-footer">
            <div className="app-footer-inner">
                <div>
                    Colors are screen approximations — always check real skeins. Brand names are trademarks of their owners; this site is not affiliated with any manufacturer.
                </div>
                <nav className="footer-links" aria-label="Footer">
                    <Link to="/about">About</Link>
                    <Link to="/about#privacy">Privacy</Link>
                    {hasAffiliatePrograms() && <Link to="/about#disclosures">Disclosures</Link>}
                    {kofiUrl && <a href={kofiUrl} target="_blank" rel="noopener noreferrer">☕ Support on Ko-fi</a>}
                    {githubSponsorsUrl && <a href={githubSponsorsUrl} target="_blank" rel="noopener noreferrer">GitHub Sponsors</a>}
                    <a href={SITE_CONFIG.repoUrl} target="_blank" rel="noopener noreferrer">Source</a>
                </nav>
            </div>
        </footer>
    );
};
