import { defineConfig } from '@playwright/test';

// System tests: the production build served by `vite preview`, under the same base path as
// GitHub Pages (and with the strict CSP of index.html). Run with `npm run test:e2e`.
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  retries: 0,
  reporter: [['list']],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173/inkless-studio/',
    reuseExistingServer: false,
    timeout: 120_000,
  },
  use: {
    baseURL: 'http://localhost:4173',
    // Playwright's Chromium, installed with `npx playwright install chromium`.
    browserName: 'chromium',
    locale: 'en-US',
    timezoneId: 'Europe/Stockholm',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
