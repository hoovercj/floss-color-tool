import { Download, PackagePlus, ShieldCheck, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router';
import { ThreadListInput } from '../components/ThreadListInput';
import { Swatch } from '../components/Swatch';
import { ThreadRef } from '../components/ThreadRef';
import { BRANDS, getBrand } from '../data/brands';
import { useCatalog } from '../data/catalog-context';
import { parsePaletteText } from '../lib/palette-codec';
import type { Thread } from '../models/thread';
import { requestPersistentStorage } from '../state/storage';
import { addToStash, exportUserData, importUserData, setStashQty, stashStore, useFavorites, usePalettes, useStash } from '../state/user-data';

export const downloadFile = (filename: string, content: string, type: string) => {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const csvEscape = (value: string) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

export const StashPage = () => {
    const catalog = useCatalog();
    const stash = useStash();
    const favorites = useFavorites();
    const palettes = usePalettes();
    const [input, setInput] = useState('');
    const [inputBrand, setInputBrand] = useState(BRANDS[0].id);
    const [message, setMessage] = useState<string>();
    const [addMessage, setAddMessage] = useState<string>();
    const [pendingImport, setPendingImport] = useState<{ name: string; json: string }>();
    const [persisted, setPersisted] = useState<boolean>();
    const fileInput = useRef<HTMLInputElement>(null);

    const count = Object.keys(stash).length;
    const hasData = count > 0 || favorites.length > 0 || palettes.length > 0;

    useEffect(() => {
        if (count > 0) {
            requestPersistentStorage().then(setPersisted);
        }
    }, [count]);

    const grouped = useMemo(() => BRANDS.map(brand => ({
        brand,
        threads: catalog.threadsByBrand[brand.id].filter(thread => stash[thread.key]),
    })).filter(group => group.threads.length > 0), [catalog, stash]);

    const pending = useMemo(() => parsePaletteText(input, inputBrand, catalog.lookup), [input, inputBrand, catalog]);

    const add = (event: FormEvent) => {
        event.preventDefault();
        addToStash(pending.items);
        const added = `Added ${pending.items.length} color${pending.items.length === 1 ? '' : 's'}.`;
        // Keep unrecognised codes in the box (with their brand) so they can be corrected.
        setAddMessage(pending.unknown.length ? `${added} Fix the unrecognised codes below to add them too.` : added);
        let currentBrand = inputBrand;
        setInput(pending.unknownTokens.map(({ token, brandId }) => {
            const prefix = brandId !== currentBrand ? `${getBrand(brandId)?.name ?? brandId} ` : '';
            currentBrand = brandId;
            return prefix + token;
        }).join(' '));
    };

    const exportBackup = () => downloadFile(
        `floss-color-tool-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(exportUserData(), null, 2),
        'application/json',
    );

    const exportCsv = () => {
        const lines = grouped.flatMap(({ brand, threads }) =>
            threads.map(thread => [brand.name, thread.code, thread.name, String(stash[thread.key].qty)].map(csvEscape).join(',')));
        downloadFile('my-floss-stash.csv', ['brand,code,name,qty', ...lines].join('\n'), 'text/csv');
    };

    const importBackup = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (file) {
            setPendingImport({ name: file.name, json: await file.text() });
            setMessage(undefined);
        }
    };

    const applyImport = (mode: 'merge' | 'replace') => {
        if (!pendingImport) {
            return;
        }
        try {
            const result = importUserData(pendingImport.json, mode);
            setMessage(`Restored ${result.stash} stash colors, ${result.favorites} favorites and ${result.palettes} palettes.`);
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Restore failed.');
        }
        setPendingImport(undefined);
    };

    return (
        <div className="page page-narrow">
            <div className="page-header">
                <div>
                    <h1>My stash</h1>
                    <p className="muted">{count === 0 ? 'Keep track of the floss you own.' : `${count} color${count === 1 ? '' : 's'} across ${grouped.length} brand${grouped.length === 1 ? '' : 's'}.`}</p>
                </div>
                <div className="row-gap">
                    <button type="button" className="btn" onClick={exportBackup} disabled={!hasData} title="Download your stash, favorites and saved palettes">
                        <Download size={16} /> Back up
                    </button>
                    <button type="button" className="btn" onClick={() => fileInput.current?.click()}><Upload size={16} /> Restore</button>
                    <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={importBackup} />
                </div>
            </div>

            {pendingImport && (
                <div className="notice" role="dialog" aria-label="Restore backup" style={{ marginBottom: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{ flex: '1 1 260px' }}>
                        Restore <strong>{pendingImport.name}</strong>? <em>Merge</em> keeps everything you have and adds the backup (keeping the higher skein counts). <em>Replace</em> swaps your data for the backup.
                    </span>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => applyImport('merge')}>Merge</button>
                    <button type="button" className="btn btn-sm" onClick={() => applyImport('replace')}>Replace</button>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => setPendingImport(undefined)}>Cancel</button>
                </div>
            )}
            {message && !pendingImport && <p role="status" className="muted">{message}</p>}

            <div className="stack">
                <form className="card stack" onSubmit={add}>
                    <h2>Add colors you own</h2>
                    <ThreadListInput
                        text={input}
                        onTextChange={setInput}
                        defaultBrand={inputBrand}
                        onDefaultBrandChange={setInputBrand}
                        label="Colors to add"
                        minHeight={96}
                    />
                    <div className="row-gap">
                        <button type="submit" className="btn btn-primary" disabled={pending.items.length === 0}>
                            <PackagePlus size={16} /> {pending.items.length > 1 ? `Add ${pending.items.length} colors to stash` : 'Add to stash'}
                        </button>
                        {addMessage && <span role="status" className="muted">{addMessage}</span>}
                    </div>
                </form>

                <p className="notice">
                    {persisted ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
                    <span>
                        Your stash is stored only in this browser. Nothing is uploaded. {persisted ? 'Your browser has agreed to keep it, but' : 'Browsers can clear site data (Safari does after 7 days without a visit), so'} use <strong>Back up</strong> now and then to keep a copy, or to move it to another device.
                    </span>
                </p>

                {count === 0 ? (
                    <div className="empty-state">
                        Your stash is empty. Add colors above, or use the package button while <Link to="/">browsing</Link>.
                    </div>
                ) : (
                    <>
                        {grouped.map(({ brand, threads }) => (
                            <section key={brand.id} className="card">
                                <div className="page-header" style={{ marginBottom: 4 }}>
                                    <h2>{brand.name} <span className="badge">{threads.length}</span></h2>
                                </div>
                                <table className="list-table">
                                    <thead>
                                        <tr><th>Color</th><th>Name</th><th>Skeins</th><th><span className="visually-hidden">Remove</span></th></tr>
                                    </thead>
                                    <tbody>
                                        {threads.map(thread => (
                                            <tr key={thread.key}>
                                                <td><ThreadRef thread={thread} showBrand={false} /></td>
                                                <td className="muted">{thread.name}</td>
                                                <td>
                                                    <QuantityInput thread={thread} qty={stash[thread.key].qty} />
                                                </td>
                                                <td style={{ textAlign: 'right' }}>
                                                    <button type="button" className="icon-btn" aria-label={`Remove ${thread.code}`} onClick={() => setStashQty(thread.key, 0)}>
                                                        <Trash2 size={16} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </section>
                        ))}
                        <div className="row-gap">
                            <div className="palette-strip" aria-hidden>
                                {grouped.flatMap(group => group.threads).slice(0, 60).map(thread => <Swatch key={thread.key} thread={thread} width={18} height={18} />)}
                            </div>
                        </div>
                        <div className="row-gap">
                            <button type="button" className="btn" onClick={exportCsv}><Download size={16} /> Export CSV</button>
                            <button
                                type="button"
                                className="btn btn-ghost"
                                onClick={() => window.confirm('Remove every color from your stash?') && stashStore.reset()}
                            >
                                <Trash2 size={16} /> Clear stash
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

/** Lets the user freely edit the number; saves valid values on blur/Enter and reverts invalid ones. */
const QuantityInput = ({ thread, qty }: { thread: Thread; qty: number }) => {
    const [draft, setDraft] = useState(String(qty));
    useEffect(() => setDraft(String(qty)), [qty]);

    const commit = () => {
        const value = Math.floor(Number(draft));
        if (draft.trim() !== '' && Number.isFinite(value) && value >= 1) {
            setStashQty(thread.key, value);
            setDraft(String(value));
        } else {
            setDraft(String(qty));
        }
    };

    return (
        <input
            className="input qty-input"
            type="number"
            min={1}
            inputMode="numeric"
            value={draft}
            aria-label={`Skeins of ${thread.code}`}
            onChange={event => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={event => event.key === 'Enter' && commit()}
        />
    );
};
