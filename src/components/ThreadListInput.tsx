import { useId, useMemo, useState, type ReactNode } from 'react';
import { useCatalog } from '../data/catalog-context';
import { parsePaletteText } from '../lib/palette-codec';
import { BrandSelect } from './BrandSelect';
import { useDebouncedValue } from './hooks';

interface ThreadListInputProps {
    text: string;
    onTextChange: (text: string) => void;
    defaultBrand: string;
    onDefaultBrandChange: (brandId: string) => void;
    /** Accessible name of the text box. */
    label: string;
    placeholder?: string;
    /** Extra controls shown before the brand picker (e.g. a palette name). */
    leading?: ReactNode;
    minHeight?: number;
}

/**
 * Text box for lists of thread codes ("310 321x2 Anchor 403"), shared by the palette and stash pages.
 * Unrecognised codes are reported once the user pauses typing (or leaves the box), so half-typed
 * codes aren't flagged; errors that get fixed disappear immediately.
 */
export const ThreadListInput = ({ text, onTextChange, defaultBrand, onDefaultBrandChange, label, placeholder = '310 321x2 3865 B5200\nAnchor 403 1', leading, minHeight = 140 }: ThreadListInputProps) => {
    const catalog = useCatalog();
    const [editing, setEditing] = useState(false);
    const debouncedText = useDebouncedValue(text, 1000);
    const errorId = useId();
    const brandId = useId();

    const unknown = useMemo(() => parsePaletteText(text, defaultBrand, catalog.lookup).unknown, [text, defaultBrand, catalog]);
    const debouncedUnknown = useMemo(
        () => parsePaletteText(debouncedText, defaultBrand, catalog.lookup).unknown,
        [debouncedText, defaultBrand, catalog],
    );
    const settled = !editing || debouncedText === text;
    const unknownToShow = settled ? unknown : debouncedUnknown.filter(token => unknown.includes(token));

    return (
        <div className="stack thread-list-input">
            <div className="row-gap">
                {leading}
                <label className="field" htmlFor={brandId}>Default brand</label>
                <BrandSelect id={brandId} value={defaultBrand} onChange={onDefaultBrandChange} />
            </div>
            <textarea
                className="textarea"
                style={{ minHeight }}
                value={text}
                onChange={event => {
                    onTextChange(event.target.value);
                    setEditing(true);
                }}
                onBlur={() => setEditing(false)}
                aria-label={label}
                aria-invalid={unknownToShow.length > 0}
                aria-describedby={unknownToShow.length > 0 ? errorId : undefined}
                placeholder={placeholder}
            />
            {unknownToShow.length > 0 && (
                <p className="field-error" id={errorId} role="alert">
                    Not recognised: {unknownToShow.join(', ')}
                </p>
            )}
            <p className="muted thread-list-help">
                Separate codes with spaces, commas or new lines. Add quantities after the code using <span className="mono">x2</span>, for
                example <span className="mono">ECRUx2</span>. Codes use the default brand; type a brand name to switch, for example{' '}
                <span className="mono">310 321x2 Anchor 403</span>.
            </p>
        </div>
    );
};
