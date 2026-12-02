import { MantineProvider } from '@mantine/core';
import { configure, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { createMemoryRouter, Route, RouterProvider, Routes } from 'react-router';
import { LocationProbe } from './LocationProbe';
import { BUILT_IN_MEDIA_PROFILES } from '../media/presets';
import type { MediaProfile } from '../media/types';
import type { PrinterConnection } from '../printer';
import { theme } from '../theme';
import { beforeEach, vi, type Mock } from 'vitest';
import { setUpEmptyDatabase } from '../storage/testFixtures';

/**
 * Renders a screen inside the Mantine theme and a memory (data) router. `path` is the route pattern
 * the screen is mounted at, `route` the URL to start on. A `location` output shows where the
 * app navigated to.
 */
export function renderScreen(ui: ReactElement, options: { path?: string; route?: string } = {}) {
  const { path = '/', route = path } = options;
  return render(
    <MantineProvider theme={theme} env="test">
      <RouterProvider
        router={createMemoryRouter(
          [
            {
              path: '*',
              element: (
                <>
                  <Routes>
                    <Route path={path} element={ui} />
                    <Route path="*" element={null} />
                  </Routes>
                  <LocationProbe />
                </>
              ),
            },
          ],
          { initialEntries: [route] },
        )}
      />
    </MantineProvider>,
  );
}

/** A built-in paper roll by id; fails the test when the id is wrong. */
export function builtInRoll(id: string): MediaProfile {
  const roll = BUILT_IN_MEDIA_PROFILES.find((candidate) => candidate.id === id);
  if (roll === undefined) throw new Error(`No built-in roll ${id}`);
  return roll;
}

/** A connected classic cat printer: untested, black and white only, can't pull paper back. */
export function fakeClassicConnection(overrides: Partial<PrinterConnection> = {}) {
  const base = fakeConnection();
  return fakeConnection({
    driverId: 'classic',
    name: 'GB02',
    experimental: true,
    capabilities: {
      ...base.capabilities,
      modes: ['1bpp'],
      canRetract: false,
      reportsBattery: false,
      reportsTemperature: false,
      labelMode: false,
    },
    status: { activity: 'standby', batteryPercent: null, temperatureC: null, fault: null },
    ...overrides,
  });
}

/** A connected printer that records what it is asked to do, without any transport. */
export function fakeConnection(
  overrides: Partial<PrinterConnection> = {},
): Omit<PrinterConnection, 'print'> & { print: Mock<PrinterConnection['print']> } {
  const print = vi.fn<PrinterConnection['print']>(() => Promise.resolve());
  return {
    driverId: 'mxw01',
    name: 'MXW01',
    capabilities: {
      widthDots: 384,
      dotsPerMm: 8,
      modes: ['1bpp', '4bpp'],
      darknessLevels: 5,
      canFeed: true,
      canRetract: true,
      reportsBattery: true,
      reportsTemperature: true,
      labelMode: true,
    },
    firmware: null,
    experimental: false,
    status: { activity: 'standby', batteryPercent: 82, temperatureC: 31, fault: null },
    printing: false,
    on: () => () => undefined,
    getStatus: () => Promise.reject(new Error('not used')),
    feed: () => Promise.resolve(),
    retract: () => Promise.resolve(),
    disconnect: () => Promise.resolve(),
    ...overrides,
    print,
  };
}

// Menus and dialogs animate and live queries are asynchronous; a loaded machine needs patience.
configure({ asyncUtilTimeout: 10_000 });

class ResizeObserverStub implements ResizeObserver {
  observe(): void {
    // jsdom has no layout
  }
  unobserve(): void {
    // jsdom has no layout
  }
  disconnect(): void {
    // jsdom has no layout
  }
}

/**
 * An empty database per test, plus the `ResizeObserver` stub Mantine needs. (The database helper
 * unstubs every global after each test, which also removes the stub from `src/test/setup.ts`.)
 */
export function setUpScreenTest(): void {
  // Screens with menus and dialogs are slow when the whole suite runs in parallel.
  vi.setConfig({ testTimeout: 40_000 });
  setUpEmptyDatabase();
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
  });
}
