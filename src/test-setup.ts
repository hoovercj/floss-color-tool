import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';

// The app tests render full brand tables; give async queries headroom on slow or busy CI machines.
configure({ asyncUtilTimeout: 5000 });

// jsdom doesn't implement ResizeObserver.
globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};

// jsdom doesn't implement scrollIntoView.
Element.prototype.scrollIntoView ??= function scrollIntoView() {};
