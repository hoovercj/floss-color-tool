import type { CSSProperties } from 'react';
import type { Thread } from '../models/thread';

interface SwatchProps {
    thread?: Pick<Thread, 'hex' | 'stops' | 'type'>;
    hex?: string;
    width?: number | string;
    height?: number | string;
    title?: string;
    className?: string;
}

export const swatchBackground = (thread: Pick<Thread, 'hex' | 'stops'>): string =>
    thread.stops ? `linear-gradient(90deg, ${thread.stops.map(stop => `#${stop}`).join(', ')})` : `#${thread.hex}`;

export const Swatch = ({ thread, hex, width = 32, height = 22, title, className = '' }: SwatchProps) => {
    const style: CSSProperties = {
        width,
        height,
        background: thread ? swatchBackground(thread) : `#${hex}`,
    };
    const metallic = thread?.type === 'metallic' ? ' swatch-metallic' : '';
    return <span className={`swatch${metallic} ${className}`} style={style} title={title} role={title ? 'img' : undefined} aria-label={title} />;
};
