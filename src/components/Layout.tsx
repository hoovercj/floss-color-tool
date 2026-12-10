import { Columns2, Image, Info, LayoutList, Monitor, Moon, Package, Palette, Sun } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { SITE_CONFIG } from '../config';
import { BRANDS } from '../data/brands';
import { updateSettings, useCompare, useSettings, useStash, type ThemePreference } from '../state/user-data';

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

const NavItem = ({ to, icon, label, badge, end }: { to: string; icon: ReactNode; label: string; badge?: number; end?: boolean }) => (
    <NavLink to={to} end={end} className={({ isActive }) => (isActive ? 'active' : undefined)}>
        {icon}
        <span className="nav-label">{label}</span>
        {badge ? <span className="nav-badge" aria-label={`${badge} items`}>{badge}</span> : null}
    </NavLink>
);

export const Header = () => {
    const theme = useApplyTheme();
    const stash = useStash();
    const compare = useCompare();
    const { pathname } = useLocation();
    const headerRef = useRef<HTMLElement>(null);
    const browsing = pathname === '/' || BRANDS.some(brand => pathname.startsWith(`/${brand.id}`));
    const ThemeIcon = THEME_ICONS[theme];
    const nextTheme = THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length];

    // Sticky elements below the header need its real height, which changes when the nav wraps on small screens.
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

    return (
        <header className="app-header" ref={headerRef}>
            <div className="app-header-inner">
                <Link to="/" className="logo"><LogoMark /> Floss Color Tool</Link>
                <nav className="main-nav" aria-label="Main">
                    <NavLink to="/" className={browsing ? 'active' : undefined}>
                        <LayoutList size={16} /><span className="nav-label">Browse</span>
                    </NavLink>
                    <NavItem to="/palette" icon={<Palette size={16} />} label="Palette" />
                    <NavItem to="/stash" icon={<Package size={16} />} label="My stash" badge={Object.keys(stash).length} />
                    <NavItem to="/compare" icon={<Columns2 size={16} />} label="Compare" badge={compare.length} />
                    <NavItem to="/image" icon={<Image size={16} />} label="From image" />
                    <NavItem to="/about" icon={<Info size={16} />} label="About" />
                </nav>
                <div className="header-actions">
                    <button
                        type="button"
                        className="icon-btn"
                        onClick={() => updateSettings({ theme: nextTheme })}
                        aria-label={`Theme: ${theme}. Switch to ${nextTheme}.`}
                        title={`Theme: ${theme}`}
                    >
                        <ThemeIcon size={17} />
                    </button>
                </div>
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
                    <Link to="/about#disclosures">Disclosures</Link>
                    <Link to="/about#data">Data sources</Link>
                    {kofiUrl && <a href={kofiUrl} target="_blank" rel="noopener noreferrer">☕ Support on Ko-fi</a>}
                    {githubSponsorsUrl && <a href={githubSponsorsUrl} target="_blank" rel="noopener noreferrer">GitHub Sponsors</a>}
                    <a href={SITE_CONFIG.repoUrl} target="_blank" rel="noopener noreferrer">Source</a>
                </nav>
            </div>
        </footer>
    );
};
