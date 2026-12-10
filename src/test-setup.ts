import '@testing-library/jest-dom/vitest';

// jsdom doesn't implement ResizeObserver.
globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};
