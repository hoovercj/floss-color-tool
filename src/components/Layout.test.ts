import { chooseLayout } from './Layout';

// Natural widths measured in the browser: logo 148, menu with labels 581, menu as icons 202, support + theme buttons 196.
const layoutAt = (available: number) => chooseLayout(available, 148, 581, 202, 196);

describe('chooseLayout', () => {
    it('prefers labels on one line, then labels on a second line, then icons on one line, then icons on a second line', () => {
        expect(layoutAt(1200)).toBe('inline-labels');
        expect(layoutAt(900)).toBe('wrap-labels');
        expect(layoutAt(580)).toBe('inline-icons');
        expect(layoutAt(500)).toBe('wrap-icons');
    });
});
