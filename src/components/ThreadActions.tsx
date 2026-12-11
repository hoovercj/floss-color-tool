import { Scale, PackageCheck, PackagePlus, Star } from 'lucide-react';
import type { MouseEvent } from 'react';
import type { Thread } from '../models/thread';
import { toggleCompare, toggleFavorite, toggleStash, useCompare, useFavorites, useStash } from '../state/user-data';

const stop = (handler: () => void) => (event: MouseEvent) => {
    event.stopPropagation();
    handler();
};

export const ThreadActions = ({ thread }: { thread: Thread }) => {
    const favorites = useFavorites();
    const stash = useStash();
    const compare = useCompare();

    const isFavorite = favorites.includes(thread.key);
    const inStash = Boolean(stash[thread.key]);
    const inCompare = compare.includes(thread.key);
    const label = [thread.code, thread.name].filter(Boolean).join(' ');

    return (
        <span className="row-actions">
            <button
                type="button"
                className="icon-btn"
                aria-pressed={isFavorite}
                aria-label={`${isFavorite ? 'Remove' : 'Add'} ${label} ${isFavorite ? 'from' : 'to'} favorites`}
                title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                onClick={stop(() => toggleFavorite(thread.key))}
            >
                <Star size={17} fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
            <button
                type="button"
                className="icon-btn"
                aria-pressed={inStash}
                aria-label={`${inStash ? 'Remove' : 'Add'} ${label} ${inStash ? 'from' : 'to'} my stash`}
                title={inStash ? 'In your stash — click to remove' : 'Add to my stash'}
                onClick={stop(() => toggleStash(thread.key))}
            >
                {inStash ? <PackageCheck size={17} /> : <PackagePlus size={17} />}
            </button>
            <button
                type="button"
                className="icon-btn"
                aria-pressed={inCompare}
                aria-label={`${inCompare ? 'Remove' : 'Add'} ${label} ${inCompare ? 'from' : 'to'} compare`}
                title={inCompare ? 'Remove from compare' : 'Add to compare'}
                onClick={stop(() => toggleCompare(thread.key))}
            >
                <Scale size={17} />
            </button>
        </span>
    );
};
