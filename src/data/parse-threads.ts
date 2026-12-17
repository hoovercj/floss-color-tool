import { averageLab, hexToLab, isValidHex, labToHex, normalizeHex } from '../lib/color';
import { threadKey, type Brand, type Thread, type ThreadType } from '../models/thread';

const THREAD_TYPES: ThreadType[] = ['solid', 'variegated', 'metallic'];

const splitCsvLine = (line: string): string[] => {
    const values: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (inQuotes) {
            if (char === '"' && line[i + 1] === '"') {
                current += '"';
                i++;
            } else if (char === '"') {
                inQuotes = false;
            } else {
                current += char;
            }
        } else if (char === '"') {
            inQuotes = true;
        } else if (char === ',') {
            values.push(current);
            current = '';
        } else {
            current += char;
        }
    }
    values.push(current);
    return values.map(value => value.trim());
};

export const parseThreadCsv = (csv: string, brand: Brand): Thread[] => {
    const [header, ...lines] = csv.trim().split(/\r?\n/);
    const columns = splitCsvLine(header).map(column => column.toLowerCase());
    const codeIndex = columns.indexOf('code');
    const nameIndex = columns.indexOf('name');
    const hexIndex = columns.indexOf('hex');
    const typeIndex = columns.indexOf('type');
    if (codeIndex < 0 || nameIndex < 0 || hexIndex < 0) {
        throw new Error(`Thread data for ${brand.id} must have code, name and hex columns`);
    }

    return lines.filter(line => line.trim()).map((line, index) => {
        const values = splitCsvLine(line);
        const code = values[codeIndex];
        const stops = values[hexIndex].split('|').map(normalizeHex);
        if (!code || stops.some(stop => !isValidHex(stop))) {
            throw new Error(`Invalid thread data for ${brand.id} on line ${index + 2}: ${line}`);
        }

        const declaredType = typeIndex >= 0 ? values[typeIndex] as ThreadType : undefined;
        const type = declaredType && THREAD_TYPES.includes(declaredType)
            ? declaredType
            : stops.length > 1 ? 'variegated' : brand.defaultType;

        // Multi-color threads are compared using their perceptual (Lab) average.
        const lab = stops.length > 1 ? averageLab(stops.map(hexToLab)) : hexToLab(stops[0]);
        const name = values[nameIndex] ?? '';
        return {
            key: threadKey(brand.id, code),
            brandId: brand.id,
            code,
            // Some brands use the color name as the code (Classic Colorworks "Almost Auburn");
            // don't repeat it as a separate name.
            name: name.toLowerCase() === code.toLowerCase() ? '' : name,
            hex: stops.length > 1 ? labToHex(lab) : stops[0],
            stops: stops.length > 1 ? stops : undefined,
            type,
            lab,
        };
    });
};
