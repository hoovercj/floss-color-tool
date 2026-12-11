import type { ReactNode, SelectHTMLAttributes } from 'react';
import { BRAND_GROUPS, BRANDS } from '../data/brands';

interface BrandSelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> {
    value: string;
    onChange: (brandId: string) => void;
    /** Brand ids to leave out of the list. */
    exclude?: string[];
    /** Optional first entry, e.g. a "choose a brand" prompt. */
    placeholder?: string;
    /** Extra options appended after the brands, e.g. "My stash". */
    children?: ReactNode;
}

/** Brand picker grouped by thread type (stranded cotton, hand-dyed, specialty). */
export const BrandSelect = ({ value, onChange, exclude = [], placeholder, className = 'select', children, ...rest }: BrandSelectProps) => (
    <select {...rest} className={className} value={value} onChange={event => onChange(event.target.value)}>
        {placeholder !== undefined && <option value="" disabled>{placeholder}</option>}
        {BRAND_GROUPS.map(group => {
            const brands = BRANDS.filter(brand => brand.group === group && !exclude.includes(brand.id));
            return brands.length === 0 ? null : (
                <optgroup key={group} label={group}>
                    {brands.map(brand => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
                </optgroup>
            );
        })}
        {children}
    </select>
);
