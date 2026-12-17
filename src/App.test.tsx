import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { compareStore, favoritesStore, settingsStore, stashStore } from './state/user-data';

const renderAt = (path: string) => {
    window.history.pushState({}, '', `/floss-color-tool${path}`);
    return render(<App />);
};

beforeEach(() => {
    stashStore.reset();
    compareStore.reset();
    settingsStore.reset();
    favoritesStore.reset();
});

describe('App', () => {
    it('shows the DMC table with computed Anchor matches by default', async () => {
        renderAt('/');
        const row = (await screen.findByText('Black', { selector: 'td' })).closest('tr')!;
        expect(within(row).getByText('310')).toBeInTheDocument();
        expect(screen.getByRole('columnheader', { name: 'Closest Anchor' })).toBeInTheDocument();
    });

    it('keeps old brand URLs working', async () => {
        renderAt('/anchor');
        expect(await screen.findByRole('combobox', { name: 'Browse brand' })).toHaveValue('anchor');
        expect(screen.getByRole('combobox', { name: 'Compare with brand' })).toHaveValue('dmc');
    });

    it('ignores brand settings saved in an older format', async () => {
        settingsStore.set({ ...settingsStore.get(), compareBrand: { dmc: 'madeira' } as unknown as string, detailBrands: 'anchor' as unknown as string[] });
        renderAt('/dmc');
        expect(await screen.findByRole('combobox', { name: 'Compare with brand' })).toHaveValue('anchor');
    });

    it('swaps the browsed and compared brands', async () => {
        const user = userEvent.setup();
        renderAt('/dmc');
        await user.selectOptions(await screen.findByRole('combobox', { name: 'Compare with brand' }), 'madeira');
        expect(screen.getByRole('columnheader', { name: 'Closest Madeira' })).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /^Swap/ }));
        expect(screen.getByRole('combobox', { name: 'Browse brand' })).toHaveValue('madeira');
        expect(screen.getByRole('combobox', { name: 'Compare with brand' })).toHaveValue('dmc');
        expect(window.location.pathname).toBe('/floss-color-tool/madeira');
    });

    it('lets the user remove and add brand columns in the expanded row, and remembers them', async () => {
        const user = userEvent.setup();
        renderAt('/');
        await user.click(await screen.findByRole('button', { name: 'Show details for DMC 310' }));
        expect(screen.getByRole('region', { name: 'Anchor' })).toBeInTheDocument();
        expect(screen.getByRole('region', { name: 'Madeira' })).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Remove Madeira column' }));
        expect(screen.queryByRole('region', { name: 'Madeira' })).not.toBeInTheDocument();

        await user.selectOptions(screen.getByRole('combobox', { name: 'Add a brand column' }), 'cosmo');
        expect(screen.getByRole('region', { name: 'Cosmo' })).toBeInTheDocument();
        expect(settingsStore.get().detailBrands).toEqual(['anchor', 'cosmo']);

        await user.click(screen.getByRole('button', { name: 'Reset to the default brand columns' }));
        expect(screen.getByRole('region', { name: 'Madeira' })).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Cosmo' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Reset to the default brand columns' })).toBeDisabled();
    });

    it('expands a row into ranked matches per brand', async () => {
        const user = userEvent.setup();
        renderAt('/');
        await user.click(await screen.findByRole('button', { name: 'Show details for DMC 310' }));
        const anchorColumn = screen.getByRole('region', { name: 'Anchor' });
        const matches = within(anchorColumn).getAllByRole('link');
        expect(matches).toHaveLength(5);
        expect(matches[0]).toHaveAccessibleName(/^Anchor 403 — Black, [a-z ]+$/);
    });

    it('adds a color to the stash and matches against it', async () => {
        const user = userEvent.setup();
        renderAt('/');
        await user.click(await screen.findByRole('button', { name: /Add 321 .* to my stash/ }));
        expect(stashStore.get()['dmc:321']).toEqual({ qty: 1 });

        await user.selectOptions(screen.getByRole('combobox', { name: 'Match from' }), 'owned');
        expect(screen.getByRole('columnheader', { name: 'Closest you own' })).toBeInTheDocument();
    });

    it('adds colors to compare by searching, filters by brand, and removes them', async () => {
        const user = userEvent.setup();
        renderAt('/compare');
        const search = await screen.findByRole('combobox', { name: /Add a color/ });

        await user.type(search, 'yellow');
        const options = await screen.findAllByRole('option');
        expect(options.length).toBeGreaterThan(5);
        await user.keyboard('{Enter}');
        expect(compareStore.get()).toHaveLength(1);
        expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true');

        await user.click(screen.getByRole('button', { name: /Search in brands: DMC, Anchor/ }));
        await user.click(screen.getByRole('button', { name: 'Only Anchor' }));
        expect(screen.getByRole('button', { name: /Search in brands: Anchor/ })).toBeInTheDocument();
        expect(settingsStore.get().compareSearchBrands).toEqual(['anchor']);
        await user.click(search);
        const anchorOptions = await screen.findAllByRole('option');
        expect(anchorOptions.every(option => option.textContent?.startsWith('Anchor'))).toBe(true);
        await user.click(anchorOptions.find(option => option.getAttribute('aria-selected') === 'false')!);
        expect(compareStore.get()).toHaveLength(2);

        const [first] = compareStore.get();
        const removeButtons = screen.getAllByRole('button', { name: /^Remove / });
        await user.click(removeButtons[0]);
        expect(compareStore.get()).not.toContain(first);
    });

    it('flags unrecognised palette codes only after the user pauses typing', async () => {
        const user = userEvent.setup();
        renderAt('/palette');
        const input = await screen.findByRole('textbox', { name: 'Palette colors' });

        await user.type(input, '310 x 2');
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        expect(input).toHaveAttribute('aria-invalid', 'false');

        expect(await screen.findByRole('alert', {}, { timeout: 3000 })).toHaveTextContent('Not recognised: x');
        expect(input).toHaveAttribute('aria-invalid', 'true');

        await user.clear(input);
        await user.type(input, '310x2');
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('reads the browse view options as a sentence and can match from favorites', async () => {
        const user = userEvent.setup();
        renderAt('/dmc');
        const show = await screen.findByRole('combobox', { name: 'Show' });
        await user.selectOptions(show, 'favorite');
        expect(screen.getByRole('status')).toHaveTextContent("You have no favorites yet, so there's nothing to show.");
        await user.selectOptions(screen.getByRole('combobox', { name: 'Match from' }), 'favorite');
        expect(screen.getByRole('status')).toHaveTextContent("nothing to show or match against");
        await user.selectOptions(show, 'all');
        expect(screen.getByRole('status')).toHaveTextContent("nothing to match against");

        favoritesStore.set(['anchor:403']);
        expect(await screen.findByRole('columnheader', { name: 'Closest favorite' })).toBeInTheDocument();
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
        const row = screen.getByText('Black', { selector: 'td' }).closest('tr')!;
        expect(within(row).getByText('403')).toBeInTheDocument();
    });

    it('adds to the stash from the shared list input and keeps unrecognised codes for fixing', async () => {
        const user = userEvent.setup();
        renderAt('/stash');
        const input = await screen.findByRole('textbox', { name: 'Colors to add' });
        expect(screen.getByRole('combobox', { name: 'Default brand' })).toHaveValue('dmc');
        await user.type(input, '310 Anchor 403 99999');
        await user.click(screen.getByRole('button', { name: /Add 2 colors to stash/ }));
        expect(Object.keys(stashStore.get()).sort()).toEqual(['anchor:403', 'dmc:310']);
        expect(input).toHaveValue('Anchor 99999');
        expect(await screen.findByRole('alert')).toHaveTextContent('Not recognised: 99999');
    });
    it('builds a shopping list from a shared palette, excluding owned colors', async () => {
        stashStore.set({ 'dmc:310': { qty: 1 } });
        renderAt('/palette?c=dmc:310,321*2');
        const heading = await screen.findByRole('heading', { name: /Shopping list/ });
        const section = heading.closest('section')!;
        await waitFor(() => expect(within(section).getByText(/1 of 2 colors to buy, 2 skeins/)).toBeInTheDocument());
    });
});
