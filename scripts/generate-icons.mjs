/**
 * Renders the app icons in `public/` from the SVG sources in `icons/` with Playwright's Chromium
 * (no online service). Run with `npm run icons` after changing a source.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const SOURCES = { icon: 'icons/icon.svg', maskable: 'icons/icon-maskable.svg' };

/** Output file, source and pixel size. */
const TARGETS = [
  { file: 'public/icon-192.png', source: 'icon', size: 192 },
  { file: 'public/icon-512.png', source: 'icon', size: 512 },
  { file: 'public/icon-512-maskable.png', source: 'maskable', size: 512 },
  { file: 'public/apple-touch-icon.png', source: 'icon', size: 180 },
];

const svgs = Object.fromEntries(
  await Promise.all(
    Object.entries(SOURCES).map(async ([name, path]) => [name, await readFile(path)]),
  ),
);

/** Playwright's own Chromium, or the system's Chrome when it was not downloaded. */
async function launch() {
  try {
    return await chromium.launch();
  } catch {
    return await chromium.launch({ channel: 'chrome' });
  }
}

const browser = await launch();
try {
  const page = await browser.newPage();
  for (const { file, source, size } of TARGETS) {
    const dataUri = `data:image/svg+xml;base64,${svgs[source].toString('base64')}`;
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<body style="margin:0;background:transparent"><img src="${dataUri}" width="${size}" height="${size}" style="display:block"></body>`,
    );
    await page.waitForFunction(() => document.images[0]?.complete === true);
    await writeFile(file, await page.screenshot({ omitBackground: true }));
  }
  // The favicon in vector form is the icon itself.
  await writeFile('public/favicon.svg', svgs.icon);
} finally {
  await browser.close();
}
