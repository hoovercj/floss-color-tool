import { Link } from 'react-router';
import { getBrand } from '../data/brands';
import type { Thread } from '../models/thread';
import { Swatch } from './Swatch';

export const threadHref = (thread: Thread) => `/${thread.brandId}#${encodeURIComponent(thread.code)}`;

interface ThreadRefProps {
    thread: Thread;
    showBrand?: boolean;
    showName?: boolean;
    swatch?: boolean;
}

/** Compact "swatch + brand + code (+ name)" reference that links to the thread in its brand table. */
export const ThreadRef = ({ thread, showBrand = true, showName = false, swatch = true }: ThreadRefProps) => {
    const brand = getBrand(thread.brandId);
    return (
        <span className="thread-ref">
            {swatch && <Swatch thread={thread} width={22} height={22} />}
            <Link to={threadHref(thread)} onClick={event => event.stopPropagation()} title={`${brand?.name} ${thread.code}${thread.name ? ` — ${thread.name}` : ''}`}>
                {showBrand && <span className="brand-label">{brand?.shortName} </span>}
                <span className="code">{thread.code}</span>
            </Link>
            {showName && <span className="match-name">{thread.name}</span>}
        </span>
    );
};
