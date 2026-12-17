import { Check, Search } from 'lucide-react';
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { getBrand } from '../data/brands';
import { searchThreads } from '../lib/thread-search';
import type { Thread } from '../models/thread';
import { Swatch } from './Swatch';

interface ThreadSearchBoxProps {
    candidates: readonly Thread[];
    /** Keys of threads that are already chosen; they are shown with a check mark. */
    selectedKeys: string[];
    /** Called when an option is picked; the parent decides whether that adds or removes it. */
    onToggle: (thread: Thread) => void;
    placeholder?: string;
    limit?: number;
}

/** Type-to-search combobox over threads (by number, name, color word or hex), with keyboard support. */
export const ThreadSearchBox = ({ candidates, selectedKeys, onToggle, placeholder = 'Search', limit = 60 }: ThreadSearchBoxProps) => {
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);
    const rootRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    const listId = useId();
    const deferredQuery = useDeferredValue(query);

    const { results, total, colorFamily } = useMemo(
        () => searchThreads(deferredQuery, candidates, limit),
        [deferredQuery, candidates, limit],
    );
    const showList = open && query.trim().length > 0;
    const optionId = (index: number) => `${listId}-option-${index}`;

    useEffect(() => setActive(0), [deferredQuery, candidates]);

    useEffect(() => {
        listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
    }, [active]);

    useEffect(() => {
        if (!open) {
            return;
        }
        const onPointerDown = (event: PointerEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener('pointerdown', onPointerDown);
        return () => document.removeEventListener('pointerdown', onPointerDown);
    }, [open]);

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            if (results.length > 0) {
                const step = event.key === 'ArrowDown' ? 1 : -1;
                setActive(current => (current + step + results.length) % results.length);
            }
        } else if (event.key === 'Enter') {
            if (showList && results[active]) {
                event.preventDefault();
                onToggle(results[active]);
            }
        } else if (event.key === 'Escape') {
            if (showList) {
                setOpen(false);
            } else {
                setQuery('');
            }
        }
    };

    return (
        <div className="combo" ref={rootRef}>
            <Search size={16} className="combo-icon" aria-hidden />
            <input
                className="input combo-input"
                type="search"
                role="combobox"
                aria-expanded={showList}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={showList && results[active] ? optionId(active) : undefined}
                aria-label={placeholder}
                placeholder={placeholder}
                value={query}
                onChange={event => {
                    setQuery(event.target.value);
                    setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={onKeyDown}
            />
            {showList && (
                <div className="combo-popup">
                    <ul className="combo-list" id={listId} role="listbox" aria-multiselectable="true" aria-label="Matching threads" ref={listRef}>
                        {results.map((thread, index) => {
                            const brand = getBrand(thread.brandId);
                            const selected = selectedKeys.includes(thread.key);
                            return (
                                <li
                                    key={thread.key}
                                    id={optionId(index)}
                                    data-index={index}
                                    role="option"
                                    aria-selected={selected}
                                    className={`combo-option ${index === active ? 'active' : ''}`}
                                    onPointerDown={event => event.preventDefault()}
                                    onClick={() => onToggle(thread)}
                                    onPointerMove={() => setActive(index)}
                                >
                                    <Swatch thread={thread} width={26} height={22} />
                                    <span className="combo-brand">{brand?.shortName}</span>
                                    <span className="code">{thread.code}</span>
                                    <span className="combo-name">{thread.name !== thread.code ? thread.name : ''}</span>
                                    <span className="combo-check" aria-hidden>{selected && <Check size={15} />}</span>
                                </li>
                            );
                        })}
                    </ul>
                    <div className="combo-footer" role="status">
                        {results.length === 0
                            ? 'No matching threads.'
                            : total > results.length
                                ? `Showing ${results.length} of ${total}${colorFamily ? ` ${colorFamily.names[0]} threads, most typical first` : ''}. Keep typing to narrow it down.`
                                : `${total} ${total === 1 ? 'match' : 'matches'}`}
                    </div>
                </div>
            )}
        </div>
    );
};
