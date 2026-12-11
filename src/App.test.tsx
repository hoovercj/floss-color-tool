import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { compareStore, settingsStore, stashStore } from './state/user-data';

const renderAt = (path: string) => {
    window.history.pushState({}, '', `/floss-color-tool${path}`);
    return render(<App />);
};

beforeEach(() => {
    stashStore.reset();
    compareStore.reset();
    settingsStore.reset();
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
        expect(await screen.findByRole('link', { name: 'Anchor', current: 'page' })).toBeInTheDocument();
    });

    it('expands a row into ranked matches per brand', async () => {
        const user = userEvent.setup();
        renderAt('/');
        await user.click(await screen.findByRole('button', { name: 'Show details for DMC 310' }));
        const anchorColumn = screen.getByRole('region', { name: 'Anchor' });
        const matches = within(anchorColumn).getAllByRole('link');
        expect(matches).toHaveLength(5);
        expect(matches[0]).toHaveAccessibleName(/^Anchor 403 — Black, difference \d+\.\d$/);
    });

    it('adds a color to the stash and matches against it', async () => {
        const user = userEvent.setup();
        renderAt('/');
        await user.click(await screen.findByRole('button', { name: /Add 321 .* to my stash/ }));
        expect(stashStore.get()['dmc:321']).toEqual({ qty: 1 });

        await user.click(screen.getByRole('button', { name: 'My stash' }));
        expect(screen.getByRole('columnheader', { name: 'Closest you own' })).toBeInTheDocument();
    });

    it('builds a shopping list from a shared palette, excluding owned colors', async () => {
        stashStore.set({ 'dmc:310': { qty: 1 } });
        renderAt('/palette?c=dmc:310,321*2');
        const heading = await screen.findByRole('heading', { name: /Shopping list/ });
        const section = heading.closest('section')!;
        await waitFor(() => expect(within(section).getByText(/1 of 2 colors to buy, 2 skeins/)).toBeInTheDocument());
    });
});
