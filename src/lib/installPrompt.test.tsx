import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireAppInstalled, fireInstallPrompt } from '../test/installPromptTestHelpers';
import { installInstallPromptCapture, useInstallPrompt } from './installPrompt';

installInstallPromptCapture();

afterEach(() => {
  fireAppInstalled();
  vi.restoreAllMocks();
});

describe('useInstallPrompt', () => {
  it('shows the manual steps on an iPhone, which has no install event', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',
    );
    expect(renderHook(() => useInstallPrompt()).result.current.kind).toBe('ios');
  });

  it('is none without an event in a non-iOS browser', () => {
    expect(renderHook(() => useInstallPrompt()).result.current.kind).toBe('none');
  });

  it('gives a prompt after beforeinstallprompt and prevents the default', () => {
    const { result } = renderHook(() => useInstallPrompt());
    const { event } = fireInstallPrompt();
    expect(event.defaultPrevented).toBe(true);
    expect(result.current.kind).toBe('prompt');
  });

  it('is none on a desktop, which has its own install icon', () => {
    const { result } = renderHook(() => useInstallPrompt());
    fireInstallPrompt('accepted', false);
    expect(result.current.kind).toBe('none');
  });

  it('install prompts, returns the outcome and clears the event', async () => {
    const { result } = renderHook(() => useInstallPrompt());
    const { prompt } = fireInstallPrompt('dismissed');
    const current = result.current;
    if (current.kind !== 'prompt') throw new Error('expected prompt');
    let outcome: string | undefined;
    await act(async () => {
      outcome = await current.install();
    });
    expect(prompt).toHaveBeenCalledOnce();
    expect(outcome).toBe('dismissed');
    expect(result.current.kind).toBe('none');
  });

  it('goes back to none on appinstalled', () => {
    const { result } = renderHook(() => useInstallPrompt());
    fireInstallPrompt();
    expect(result.current.kind).toBe('prompt');
    fireAppInstalled();
    expect(result.current.kind).toBe('none');
  });

  it('ignores an event that is not an install prompt', () => {
    const { result } = renderHook(() => useInstallPrompt());
    act(() => {
      window.dispatchEvent(new Event('beforeinstallprompt'));
    });
    expect(result.current.kind).toBe('none');
  });
});
