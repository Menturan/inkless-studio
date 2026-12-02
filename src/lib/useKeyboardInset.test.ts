import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useKeyboardInset } from './useKeyboardInset';

class FakeViewport extends EventTarget {
  height = 800;
  offsetTop = 0;
  resize(height: number) {
    this.height = height;
    this.dispatchEvent(new Event('resize'));
  }
}

function installViewport(): FakeViewport {
  const viewport = new FakeViewport();
  vi.stubGlobal('visualViewport', viewport);
  vi.stubGlobal('innerHeight', 800);
  return viewport;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useKeyboardInset', () => {
  it('is the part of the window the keyboard hides, and follows it', () => {
    const viewport = installViewport();
    const { result } = renderHook(() => useKeyboardInset());
    expect(result.current).toBe(0);
    act(() => {
      viewport.resize(500);
    });
    expect(result.current).toBe(300);
    act(() => {
      viewport.resize(800);
    });
    expect(result.current).toBe(0);
  });

  it('takes a scrolled visual viewport into account', () => {
    const viewport = installViewport();
    viewport.offsetTop = 100;
    const { result } = renderHook(() => useKeyboardInset());
    act(() => {
      viewport.resize(500);
    });
    expect(result.current).toBe(200);
  });

  it('is 0 when not active or without the Visual Viewport API', () => {
    const viewport = installViewport();
    viewport.height = 500;
    expect(renderHook(() => useKeyboardInset(false)).result.current).toBe(0);
    vi.stubGlobal('visualViewport', null);
    expect(renderHook(() => useKeyboardInset()).result.current).toBe(0);
  });
});
