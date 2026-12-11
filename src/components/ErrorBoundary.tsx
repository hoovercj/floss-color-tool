import { Component, type ErrorInfo, type ReactNode } from 'react';
import { settingsStore } from '../state/user-data';

interface State {
    error?: Error;
}

/** Shows a recovery message instead of a blank page if rendering fails. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
    state: State = {};

    static getDerivedStateFromError(error: Error): State {
        return { error };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error(error, info.componentStack);
    }

    private resetSettings = () => {
        settingsStore.reset();
        window.location.reload();
    };

    render() {
        if (!this.state.error) {
            return this.props.children;
        }
        return (
            <div className="page page-narrow">
                <div className="card stack" role="alert">
                    <h1>Something went wrong</h1>
                    <p className="muted" style={{ margin: 0 }}>
                        Try reloading the page. If that doesn't help, resetting your display settings usually does.
                        Your stash, favorites and palettes are not affected.
                    </p>
                    <div className="row-gap">
                        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
                        <button type="button" className="btn" onClick={this.resetSettings}>Reset settings</button>
                    </div>
                </div>
            </div>
        );
    }
}
