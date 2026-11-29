import '@testing-library/jest-dom';
import { webcrypto } from 'node:crypto';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

configure({ asyncUtilTimeout: 8000 });

// Bind Node's Web Crypto API to globalThis.crypto for SHA-256 operations in jsdom
if (!globalThis.crypto || !globalThis.crypto.subtle) {
  Object.defineProperty(globalThis, 'crypto', {
    value: webcrypto,
    configurable: true
  });
}

// Polyfill ResizeObserver for Recharts ResponsiveContainer in jsdom
class ResizeObserverPolyfill {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = ResizeObserverPolyfill;
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});
