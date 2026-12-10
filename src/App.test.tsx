import { render, screen } from '@testing-library/react';
import App from './App';

it('renders the DMC table by default', () => {
    window.history.pushState({}, '', '/floss-color-tool/');
    render(<App />);
    expect(screen.getByText('Floss Color Tool')).toBeInTheDocument();
    expect(screen.getByText('310')).toBeInTheDocument();
});
