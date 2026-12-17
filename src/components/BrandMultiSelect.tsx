import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { BRAND_GROUPS, BRANDS } from '../data/brands';

export const ALL_BRAND_IDS = BRANDS.map(brand => brand.id);

interface BrandMultiSelectProps {
    value: string[];
    onChange: (brandIds: string[]) => void;
    label?: string;
}

const summarize = (value: string[]): string => {
    if (value.length === BRANDS.length) {
        return 'All brands';
    }
    if (value.length === 0) {
        return 'No brands';
    }
    const names = BRANDS.filter(brand => value.includes(brand.id)).map(brand => brand.shortName);
    return names.length <= 2 ? names.join(', ') : `${names.length} brands`;
};

/**
 * Brand filter with checkboxes. Every row has an "only" shortcut, so picking a single brand
 * takes one click, and ticking more boxes keeps several selected.
 */
export const BrandMultiSelect = ({ value, onChange, label = 'Brands' }: BrandMultiSelectProps) => {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const panelId = useId();
    const selected = new Set(value);
    const allSelected = selected.size === BRANDS.length;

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

    const toggle = (ids: string[], include: boolean) => {
        const next = new Set(selected);
        ids.forEach(id => (include ? next.add(id) : next.delete(id)));
        onChange(ALL_BRAND_IDS.filter(id => next.has(id)));
    };

    const checkbox = (ids: string[], text: string, emphasis = false) => {
        const count = ids.filter(id => selected.has(id)).length;
        const checked = count === ids.length;
        return (
            <div className={`multi-select-row ${emphasis ? 'multi-select-row-strong' : ''}`} key={text}>
                <label>
                    <input
                        type="checkbox"
                        checked={checked}
                        ref={input => {
                            if (input) {
                                input.indeterminate = count > 0 && !checked;
                            }
                        }}
                        onChange={() => toggle(ids, !checked)}
                    />
                    {text}
                </label>
                {ids.length < BRANDS.length && (
                    <button type="button" className="multi-select-only" onClick={() => onChange(ALL_BRAND_IDS.filter(id => ids.includes(id)))} aria-label={`Only ${text}`}>
                        only
                    </button>
                )}
            </div>
        );
    };

    return (
        <div
            className="multi-select"
            ref={rootRef}
            onKeyDown={event => {
                if (event.key === 'Escape' && open) {
                    event.stopPropagation();
                    setOpen(false);
                    buttonRef.current?.focus();
                }
            }}
        >
            <button
                ref={buttonRef}
                type="button"
                className="select multi-select-button"
                aria-haspopup="true"
                aria-expanded={open}
                aria-controls={panelId}
                aria-label={`${label}: ${summarize(value)}`}
                onClick={() => setOpen(current => !current)}
            >
                <span>{summarize(value)}</span>
                <ChevronDown size={14} aria-hidden />
            </button>
            {open && (
                <div className="multi-select-panel" id={panelId} role="group" aria-label={label}>
                    {checkbox(ALL_BRAND_IDS, 'All brands', true)}
                    {BRAND_GROUPS.map(group => {
                        const brands = BRANDS.filter(brand => brand.group === group);
                        return (
                            <div key={group} className="multi-select-group">
                                {checkbox(brands.map(brand => brand.id), group, true)}
                                {brands.map(brand => checkbox([brand.id], brand.name))}
                            </div>
                        );
                    })}
                    {!allSelected && (
                        <button type="button" className="btn btn-ghost btn-sm multi-select-reset" onClick={() => onChange(ALL_BRAND_IDS)}>
                            Select all
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};
