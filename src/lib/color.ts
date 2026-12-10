export interface Lab {
    L: number;
    a: number;
    b: number;
}

export type Rgb = [number, number, number];

export const normalizeHex = (hex: string): string => hex.replace(/^#/, '').trim().toUpperCase();

export const isValidHex = (hex: string): boolean => /^[0-9A-F]{6}$/.test(normalizeHex(hex));

export const hexToRgb = (hex: string): Rgb => {
    const value = normalizeHex(hex);
    return [
        parseInt(value.slice(0, 2), 16),
        parseInt(value.slice(2, 4), 16),
        parseInt(value.slice(4, 6), 16),
    ];
};

export const rgbToHex = ([r, g, b]: Rgb): string =>
    [r, g, b]
        .map(channel => Math.round(Math.min(255, Math.max(0, channel))).toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase();

// D65 reference white
const XN = 0.95047;
const YN = 1.0;
const ZN = 1.08883;

const srgbToLinear = (channel: number): number => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};

const linearToSrgb = (channel: number): number => {
    const c = channel <= 0.0031308 ? channel * 12.92 : 1.055 * Math.pow(channel, 1 / 2.4) - 0.055;
    return c * 255;
};

const EPSILON = 216 / 24389;
const KAPPA = 24389 / 27;

const labF = (t: number): number => (t > EPSILON ? Math.cbrt(t) : (KAPPA * t + 16) / 116);
const labFInverse = (t: number): number => (t * t * t > EPSILON ? t * t * t : (116 * t - 16) / KAPPA);

export const rgbToLab = ([r, g, b]: Rgb): Lab => {
    const lr = srgbToLinear(r);
    const lg = srgbToLinear(g);
    const lb = srgbToLinear(b);

    const x = (lr * 0.4124564 + lg * 0.3575761 + lb * 0.1804375) / XN;
    const y = (lr * 0.2126729 + lg * 0.7151522 + lb * 0.072175) / YN;
    const z = (lr * 0.0193339 + lg * 0.119192 + lb * 0.9503041) / ZN;

    const fx = labF(x);
    const fy = labF(y);
    const fz = labF(z);

    return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
};

export const labToRgb = ({ L, a, b }: Lab): Rgb => {
    const fy = (L + 16) / 116;
    const fx = fy + a / 500;
    const fz = fy - b / 200;

    const x = labFInverse(fx) * XN;
    const y = (L > KAPPA * EPSILON ? fy * fy * fy : L / KAPPA) * YN;
    const z = labFInverse(fz) * ZN;

    const lr = x * 3.2404542 + y * -1.5371385 + z * -0.4985314;
    const lg = x * -0.969266 + y * 1.8760108 + z * 0.041556;
    const lb = x * 0.0556434 + y * -0.2040259 + z * 1.0572252;

    return [linearToSrgb(lr), linearToSrgb(lg), linearToSrgb(lb)];
};

export const hexToLab = (hex: string): Lab => rgbToLab(hexToRgb(hex));

export const labToHex = (lab: Lab): string => rgbToHex(labToRgb(lab));

export const averageLab = (labs: Lab[]): Lab => {
    const sum = labs.reduce((acc, lab) => ({ L: acc.L + lab.L, a: acc.a + lab.a, b: acc.b + lab.b }), { L: 0, a: 0, b: 0 });
    return { L: sum.L / labs.length, a: sum.a / labs.length, b: sum.b / labs.length };
};

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;
const toDegrees = (radians: number): number => (radians * 180) / Math.PI;
const POW25_7 = Math.pow(25, 7);
const pow7 = (x: number): number => {
    const x2 = x * x;
    return x2 * x2 * x2 * x;
};

/** CIEDE2000 color difference (Sharma, Wu & Dalal 2005) with kL = kC = kH = 1. */
export const deltaE2000 = (lab1: Lab, lab2: Lab): number => {
    const { L: L1, a: a1, b: b1 } = lab1;
    const { L: L2, a: a2, b: b2 } = lab2;

    const C1 = Math.hypot(a1, b1);
    const C2 = Math.hypot(a2, b2);
    const meanC = (C1 + C2) / 2;
    const meanC7 = pow7(meanC);
    const G = 0.5 * (1 - Math.sqrt(meanC7 / (meanC7 + POW25_7)));

    const a1p = a1 * (1 + G);
    const a2p = a2 * (1 + G);
    const C1p = Math.hypot(a1p, b1);
    const C2p = Math.hypot(a2p, b2);

    const hue = (bValue: number, aPrime: number): number => {
        if (bValue === 0 && aPrime === 0) {
            return 0;
        }
        const h = toDegrees(Math.atan2(bValue, aPrime));
        return h >= 0 ? h : h + 360;
    };
    const h1p = hue(b1, a1p);
    const h2p = hue(b2, a2p);

    const dLp = L2 - L1;
    const dCp = C2p - C1p;

    let dhp = 0;
    if (C1p * C2p !== 0) {
        dhp = h2p - h1p;
        if (dhp > 180) {
            dhp -= 360;
        } else if (dhp < -180) {
            dhp += 360;
        }
    }
    const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(toRadians(dhp / 2));

    const meanLp = (L1 + L2) / 2;
    const meanCp = (C1p + C2p) / 2;

    let meanHp = h1p + h2p;
    if (C1p * C2p !== 0) {
        if (Math.abs(h1p - h2p) <= 180) {
            meanHp = (h1p + h2p) / 2;
        } else if (h1p + h2p < 360) {
            meanHp = (h1p + h2p + 360) / 2;
        } else {
            meanHp = (h1p + h2p - 360) / 2;
        }
    }

    const T = 1
        - 0.17 * Math.cos(toRadians(meanHp - 30))
        + 0.24 * Math.cos(toRadians(2 * meanHp))
        + 0.32 * Math.cos(toRadians(3 * meanHp + 6))
        - 0.2 * Math.cos(toRadians(4 * meanHp - 63));

    const hueOffset = (meanHp - 275) / 25;
    const deltaTheta = 30 * Math.exp(-hueOffset * hueOffset);
    const meanCp7 = pow7(meanCp);
    const RC = 2 * Math.sqrt(meanCp7 / (meanCp7 + POW25_7));
    const meanLpMinus50Sq = (meanLp - 50) * (meanLp - 50);
    const SL = 1 + (0.015 * meanLpMinus50Sq) / Math.sqrt(20 + meanLpMinus50Sq);
    const SC = 1 + 0.045 * meanCp;
    const SH = 1 + 0.015 * meanCp * T;
    const RT = -Math.sin(toRadians(2 * deltaTheta)) * RC;

    const termL = dLp / SL;
    const termC = dCp / SC;
    const termH = dHp / SH;

    return Math.sqrt(termL * termL + termC * termC + termH * termH + RT * termC * termH);
};

/** Picks a readable text color (black or white) for content drawn on top of the given background. */
export const readableTextColor = (hex: string): '#000000' | '#FFFFFF' => {
    const [r, g, b] = hexToRgb(hex).map(srgbToLinear);
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return luminance > 0.179 ? '#000000' : '#FFFFFF';
};
