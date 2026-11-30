import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StandaloneOverride, useIsStandalone } from './useIsStandalone';

function mockDisplayMode(standalone: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({ matches: standalone && query === '(display-mode: standalone)' }) as MediaQueryList,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, 'standalone');
});

describe('useIsStandalone', () => {
  it('is false in a browser tab', () => {
    expect(renderHook(() => useIsStandalone()).result.current).toBe(false);
  });

  it('detects the standalone display mode', () => {
    mockDisplayMode(true);
    expect(renderHook(() => useIsStandalone()).result.current).toBe(true);
  });

  it('detects iOS navigator.standalone', () => {
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
    expect(renderHook(() => useIsStandalone()).result.current).toBe(true);
  });

  it('lets an override win in both directions', () => {
    mockDisplayMode(true);
    const wrap = (value: boolean) =>
      function Wrapper({ children }: { children: ReactNode }) {
        return <StandaloneOverride value={value}>{children}</StandaloneOverride>;
      };
    expect(renderHook(() => useIsStandalone(), { wrapper: wrap(false) }).result.current).toBe(
      false,
    );
    expect(renderHook(() => useIsStandalone(), { wrapper: wrap(true) }).result.current).toBe(true);
  });
});
