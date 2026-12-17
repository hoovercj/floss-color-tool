import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { BRAND_GROUPS, BRANDS } from '../data/brands';

export const ALL_BRAND_IDS = BRANDS.map(brand => brand.id);

export interface ExtraOption {
    id: string;
    label: string;
}

interface BrandMultiSelectProps {
    value: string[];
    onChange: (ids: string[]) => void;
    label?: string;
    /** Options listed above the brands, e.g. "My stash". */
    extraOptions?: ExtraOption[];
}

/**
 * Brand filter with checkboxes. Every row has an "only" shortcut, so picking a single brand
 * takes one click, and ticking more boxes keeps several selected.
 */
export const BrandMultiSelect = ({ value, onChange, label = 'Brands', extraOptions = [] }: BrandMultiSelectProps) => {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const panelId = useId();
    const selected = new Set(value);
    const allIds = [...extraOptions.map(option => option.id), ...ALL_BRAND_IDS];
    const allBrandsSelected = ALL_BRAND_IDS.every(id => selected.has(id));

    const nameOf = (id: string) => extraOptions.find(option => option.id === id)?.label ?? BRANDS.find(brand => brand.id === id)?.shortName ?? id;
    const summary = (() => {
        const extras = extraOptions.filter(option => selected.has(option.id)).map(option => option.label);
        const brandIds = ALL_BRAND_IDS.filter(id => selected.has(id));
        if (brandIds.length === ALL_BRAND_IDS.length) {
            return ['All brands', ...extras].join(' + ');
        }
        const names = [...extras, ...brandIds.map(nameOf)];
        if (names.length === 0) {
            return 'None selected';
        }
        return names.length <= 2 ? names.join(', ') : `${names.length} selected`;
    })();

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
        onChange(allIds.filter(id => next.has(id)));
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
                {ids.length < allIds.length && (
                    <button type="button" className="multi-select-only" onClick={() => onChange(allIds.filter(id => ids.includes(id)))} aria-label={`Only ${text}`}>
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
                aria-label={`${label}: ${summary}`}
                onClick={() => setOpen(current => !current)}
            >
                <span>{summary}</span>
                <ChevronDown size={14} aria-hidden />
            </button>
            {open && (
                <div className="multi-select-panel" id={panelId} role="group" aria-label={label}>
                    {extraOptions.length > 0 && (
                        <div className="multi-select-extras">
                            {extraOptions.map(option => checkbox([option.id], option.label, true))}
                        </div>
                    )}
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
                    {!allBrandsSelected && (
                        <button type="button" className="btn btn-ghost btn-sm multi-select-reset" onClick={() => toggle(ALL_BRAND_IDS, true)}>
                            Select all brands
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};
