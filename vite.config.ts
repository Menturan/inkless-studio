import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import type { PluginOption } from 'vite';
import { configDefaults, defineConfig } from 'vitest/config';

/** GitHub Pages serves the app below the repository name. Never use absolute `/` paths in code. */
const BASE = '/inkless-studio/';

/** Neutral ink-black brand colour and the paper-white page background (src/theme.ts). */
const THEME_COLOR = '#141414';
const BACKGROUND_COLOR = '#F6F4EF';

/**
 * The Content-Security-Policy meta tag in `index.html` is the production policy. Vite's dev server
 * needs an inline script (React refresh preamble) and a WebSocket (HMR), so in dev only, the tag
 * is replaced by a relaxed copy. The build and `vite preview` keep the strict one.
 */
function relaxedDevCsp(): PluginOption {
  return {
    name: 'inkless-studio:relaxed-dev-csp',
    apply: 'serve',
    transformIndexHtml: (html) =>
      html
        .replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
        .replace("connect-src 'self'", "connect-src 'self' ws: http://localhost:*"),
  };
}

/** The installable app and its service worker, in the production build only. */
function installableApp(): PluginOption[] {
  return VitePWA({
    base: BASE,
    strategies: 'injectManifest',
    srcDir: 'sw',
    filename: 'sw.ts',
    registerType: 'prompt',
    // The app registers the worker itself (`src/lib/appUpdate.ts`).
    injectRegister: false,
    injectManifest: {
      // The app shell: scripts, styles, HTML, fonts and icons.
      globPatterns: ['**/*.{js,css,html,woff2,png,svg,webmanifest}'],
      // The service worker's own bundle is never precached.
      globIgnores: ['**/sw.js'],
    },
    manifest: {
      id: BASE,
      name: 'Inkless Studio',
      short_name: 'Inkless',
      description:
        'Design and print on an MXW01 Bluetooth thermal printer. Works offline, keeps everything on your device.',
      lang: 'en',
      start_url: BASE,
      scope: BASE,
      display: 'standalone',
      theme_color: THEME_COLOR,
      background_color: BACKGROUND_COLOR,
      icons: [
        { src: `${BASE}icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: `${BASE}icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
        {
          src: `${BASE}icon-512-maskable.png`,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
      // Receives images shared from other apps (handled in sw/sw.ts, then #/share).
      share_target: {
        action: `${BASE}share-target`,
        method: 'POST',
        enctype: 'multipart/form-data',
        params: { files: [{ name: 'image', accept: ['image/*'] }] },
      },
    },
  });
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => ({
  base: BASE,
  define: {
    // True only when `sw.js` is actually built (see installableApp); otherwise nothing registers.
    __SERVICE_WORKER__: command === 'build' && mode !== 'test',
  },
  plugins: [react(), relaxedDevCsp(), ...(mode === 'test' ? [] : installableApp())],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    exclude: [...configDefaults.exclude, '.claude/**', '.tmp/**', 'tests/e2e/**'],
  },
}));
