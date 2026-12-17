import { ImagePlus, Lock, Palette } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type DragEvent } from 'react';
import { useNavigate } from 'react-router';
import { BrandMultiSelect } from '../components/BrandMultiSelect';
import { DeltaChip } from '../components/DeltaChip';
import { STASH_OPTION_ID, useStashThreads, useThreadPool } from '../components/hooks';
import { Swatch } from '../components/Swatch';
import { describeThread } from '../components/ThreadMatrix';
import { ThreadRef } from '../components/ThreadRef';
import { BRANDS } from '../data/brands';
import { labToHex, rgbToLab } from '../lib/color';
import type { Cluster } from '../lib/kmeans';
import type { ClusterRequest, ClusterResponse } from '../lib/kmeans.worker';
import { findClosest } from '../lib/matching';
import { encodePalette } from '../lib/palette-codec';
import type { Thread } from '../models/thread';

const MAX_SIDE = 160;

/** Downscales the image and returns its opaque pixels as packed Lab values. */
const imageToLabPixels = (image: HTMLImageElement): Float32Array => {
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.drawImage(image, 0, 0, width, height);
    const { data } = context.getImageData(0, 0, width, height);

    const pixels = new Float32Array(width * height * 3);
    let length = 0;
    for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) {
            continue;
        }
        const { L, a, b } = rgbToLab([data[i], data[i + 1], data[i + 2]]);
        pixels[length++] = L;
        pixels[length++] = a;
        pixels[length++] = b;
    }
    return pixels.slice(0, length);
};

interface PaletteEntry {
    thread: Thread;
    deltaE: number;
    share: number;
    sources: string[];
}

export const ImagePage = () => {
    const stashThreads = useStashThreads();
    const navigate = useNavigate();
    const [imageUrl, setImageUrl] = useState<string>();
    const [colorCount, setColorCount] = useState(12);
    const [pool, setPool] = useState<string[]>([BRANDS[0].id]);
    const candidates = useThreadPool(pool);
    const [clusters, setClusters] = useState<Cluster[]>();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string>();
    const [dragging, setDragging] = useState(false);
    const imageRef = useRef<HTMLImageElement>(null);
    const workerRef = useRef<Worker>(undefined);
    const requestId = useRef(0);
    const fileInput = useRef<HTMLInputElement>(null);

    useEffect(() => () => {
        workerRef.current?.terminate();
    }, []);

    useEffect(() => () => {
        if (imageUrl) {
            URL.revokeObjectURL(imageUrl);
        }
    }, [imageUrl]);

    const analyze = () => {
        const image = imageRef.current;
        if (!image || !image.complete || image.naturalWidth === 0) {
            return;
        }
        let pixels: Float32Array;
        try {
            pixels = imageToLabPixels(image);
        } catch {
            setError('Could not read that image.');
            return;
        }
        if (!workerRef.current) {
            workerRef.current = new Worker(new URL('../lib/kmeans.worker.ts', import.meta.url), { type: 'module' });
            workerRef.current.onmessage = (event: MessageEvent<ClusterResponse>) => {
                if (event.data.id === requestId.current) {
                    setClusters(event.data.clusters);
                    setBusy(false);
                }
            };
        }
        setBusy(true);
        setError(undefined);
        const request: ClusterRequest = { id: ++requestId.current, pixels, k: colorCount };
        workerRef.current.postMessage(request, [pixels.buffer]);
    };

    // Re-run when the requested number of colors changes.
    useEffect(() => {
        if (imageUrl) {
            analyze();
        }
    }, [colorCount]);

    const loadFile = (file: File | undefined) => {
        if (!file || !file.type.startsWith('image/')) {
            setError('Please choose an image file.');
            return;
        }
        setClusters(undefined);
        setError(undefined);
        setImageUrl(URL.createObjectURL(file));
    };


    const palette = useMemo<PaletteEntry[]>(() => {
        if (!clusters || !candidates?.length) {
            return [];
        }
        const total = clusters.reduce((sum, cluster) => sum + cluster.count, 0);
        const merged = new Map<string, PaletteEntry>();
        for (const cluster of clusters) {
            const match = findClosest(cluster.lab, candidates);
            if (!match) {
                continue;
            }
            const existing = merged.get(match.thread.key);
            const share = cluster.count / total;
            if (existing) {
                existing.share += share;
                existing.sources.push(labToHex(cluster.lab));
                existing.deltaE = Math.min(existing.deltaE, match.deltaE);
            } else {
                merged.set(match.thread.key, { thread: match.thread, deltaE: match.deltaE, share, sources: [labToHex(cluster.lab)] });
            }
        }
        return [...merged.values()].sort((a, b) => b.share - a.share);
    }, [clusters, candidates]);

    const openAsPalette = () => {
        const encoded = encodePalette(palette.map(entry => ({ key: entry.thread.key, qty: 1 })));
        navigate(`/palette?c=${encoded}&name=${encodeURIComponent('From image')}`);
    };

    const onDrop = (event: DragEvent) => {
        event.preventDefault();
        setDragging(false);
        loadFile(event.dataTransfer.files[0]);
    };

    const onPaste = (event: ClipboardEvent) => {
        const file = [...event.clipboardData.files].find(f => f.type.startsWith('image/'));
        if (file) {
            loadFile(file);
        }
    };

    return (
        <div className="page" onPaste={onPaste}>
            <div className="page-header">
                <div>
                    <h1>Palette from an image</h1>
                    <p className="muted">Pick out the main colors of a photo or artwork and match them to floss.</p>
                </div>
            </div>

            <div className="two-col">
                <section className="card stack">
                    <div
                        className={`dropzone ${dragging ? 'dragging' : ''}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => fileInput.current?.click()}
                        onKeyDown={event => (event.key === 'Enter' || event.key === ' ') && fileInput.current?.click()}
                        onDragOver={event => { event.preventDefault(); setDragging(true); }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={onDrop}
                    >
                        {imageUrl ? (
                            <img ref={imageRef} src={imageUrl} alt="Your uploaded image" className="image-preview" onLoad={analyze} />
                        ) : (
                            <>
                                <ImagePlus size={32} aria-hidden />
                                <strong>Choose an image</strong>
                                <span>or drop or paste one here</span>
                            </>
                        )}
                    </div>
                    <input ref={fileInput} type="file" accept="image/*" hidden onChange={event => loadFile(event.target.files?.[0])} />
                    <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                        <Lock size={13} style={{ verticalAlign: '-2px' }} /> Your image is processed entirely on your device. It's never uploaded or saved.
                    </p>
                    {error && <p role="alert" className="notice">{error}</p>}
                </section>

                <section className="card stack">
                    <div className="row-gap">
                        <label className="field">
                            Colors
                            <input type="range" min={2} max={30} value={colorCount} onChange={event => setColorCount(Number(event.target.value))} aria-label="Number of colors" />
                            <span className="mono" style={{ minWidth: 20 }}>{colorCount}</span>
                        </label>
                        <div className="field">
                            Match to
                            <BrandMultiSelect
                                value={pool}
                                onChange={setPool}
                                label="Match to"
                                extraOptions={[{ id: STASH_OPTION_ID, label: `My stash (${stashThreads.length})` }]}
                            />
                        </div>
                    </div>

                    {!imageUrl && <p className="muted">Your palette will appear here.</p>}
                    {busy && <p className="muted" role="status">Finding colors…</p>}
                    {pool.length === 0 && <p className="muted">Choose at least one brand to match against.</p>}
                    {pool.length === 1 && pool[0] === STASH_OPTION_ID && stashThreads.length === 0 && <p className="muted">Your stash is empty.</p>}

                    {palette.length > 0 && (
                        <>
                            <div className="palette-strip">
                                {palette.map(entry => <Swatch key={entry.thread.key} thread={entry.thread} />)}
                            </div>
                            <table className="list-table">
                                <thead><tr><th>Image → floss</th><th>Floss</th><th>Name</th><th>Coverage</th><th>Match</th></tr></thead>
                                <tbody>
                                    {palette.map(entry => (
                                        <tr key={entry.thread.key}>
                                            <td>
                                                <span className="swatch-group image-pair" title={`Image colors | ${describeThread(entry.thread)}`}>
                                                    <span className="image-pair-sources">
                                                        {entry.sources.slice(0, 3).map(hex => <span key={hex} style={{ background: `#${hex}` }} />)}
                                                    </span>
                                                    <Swatch thread={entry.thread} width={36} height={28} />
                                                </span>
                                            </td>
                                            <td><ThreadRef thread={entry.thread} swatch={false} /></td>
                                            <td className="muted">{entry.thread.name}</td>
                                            <td style={{ minWidth: 80 }}>
                                                <div className="coverage-bar" style={{ width: `${Math.max(4, entry.share * 100)}%` }} />
                                                <span className="muted" style={{ fontSize: 12 }}>{(entry.share * 100).toFixed(0)}%</span>
                                            </td>
                                            <td><DeltaChip deltaE={entry.deltaE} /></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            <div className="row-gap">
                                <button type="button" className="btn btn-primary" onClick={openAsPalette}><Palette size={16} /> Open as palette</button>
                                <span className="muted">to convert it, save it, or make a shopping list.</span>
                            </div>
                        </>
                    )}
                </section>
            </div>
        </div>
    );
};
