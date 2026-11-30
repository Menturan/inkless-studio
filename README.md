# Inkless Studio

An offline-first web app (PWA) for designing and printing on an **MXW01 Bluetooth thermal "cat printer"** (384 dots wide, 8 dots/mm). Everything stays on your device: documents are stored locally in the browser, and nothing is sent to a server.

Hosted on GitHub Pages under `/inkless-studio/`.

## Browser support

Printing uses Web Bluetooth, so it needs **Chrome or Edge on Android or desktop**. Web Bluetooth is **not available on iOS or in Firefox**: the app can still be used there to design, but not to print.

## Development

Needs Node 24 (`.nvmrc`). If node comes from nvm: `export PATH=~/.nvm/versions/node/v24.16.0/bin:$PATH`.

| Command            | Purpose                                                     |
| ------------------ | ----------------------------------------------------------- |
| `npm ci`           | install dependencies                                        |
| `npm run dev`      | dev server at `http://localhost:5173/inkless-studio/`       |
| `npm run build`    | typecheck and production build into `dist/`                 |
| `npm run preview`  | serve the production build                                  |
| `npm run check`    | typecheck, lint, format check, unit tests                   |
| `npm test`         | unit tests only (Vitest)                                    |
| `npm run test:e2e` | Playwright system tests (`npx playwright install chromium`) |
| `npm run format`   | format with Prettier                                        |
| `npm run icons`    | render the PNG icons in `public/` from `icons/*.svg`        |

Read `docs/architecture.md` for the design and the decision log, and `CLAUDE.md` for how we work.

## License

[GNU AGPL-3.0](LICENSE). The MXW01 driver is ported from [mrinalghosh/thermo](https://github.com/mrinalghosh/thermo) (MIT); its copyright header is kept in the ported files.
