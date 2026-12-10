import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import type { Placement } from '../config';
import { getBrand } from '../data/brands';
import { getBuyLinks } from '../lib/retail';
import type { Thread } from '../models/thread';
import { useSettings } from '../state/user-data';

/** Affiliate links for a thread. Renders nothing until an affiliate program is configured. */
export const BuyLinks = ({ thread, placement, compact = false }: { thread: Thread; placement: Placement; compact?: boolean }) => {
    const { region } = useSettings();
    const brand = getBrand(thread.brandId);
    const links = brand ? getBuyLinks(thread, brand, region, placement) : [];
    if (links.length === 0) {
        return null;
    }
    return (
        <span className="buy-links">
            {!compact && <span className="muted">Buy:</span>}
            {links.map(link => (
                <a
                    key={link.retailerId}
                    className="btn btn-sm"
                    href={link.url}
                    target="_blank"
                    rel="sponsored noopener noreferrer"
                    onClick={event => event.stopPropagation()}
                >
                    {link.label} <ExternalLink size={12} aria-hidden />
                </a>
            ))}
            <AffiliateLabel />
        </span>
    );
};

export const AffiliateLabel = () => (
    <Link to="/about#disclosures" className="affiliate-label" onClick={event => event.stopPropagation()}>
        Affiliate links*
    </Link>
);
