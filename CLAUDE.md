# Inkless Studio

An offline-first PWA (English UI) for designing and printing on Bluetooth thermal "cat printers": the MXW01 (tested) and the classic "51 78" family (experimental), all 384 dots wide at 8 dots/mm. Hosted on GitHub Pages under `/inkless-studio/`, AGPL-3.0.

**Read `docs/architecture.md` first.** It is the overview: module diagram, flows, the decision log (ADRs) and known limitations.

If a document and the code disagree, the code and its tests win; fix the document.

## How we work

- The architect/orchestrator delegates work to agents and reviews it. Review the whole diff against the spec, run the checks, and check that the tests actually cover the acceptance criteria.
- **Never change the UI without a mockup and the user's approval.**
- One commit per verified package. **Never push without asking.**
- Update the documentation (`docs/architecture.md`) in the same commit as the change. Add a decision to the ADR log in `architecture.md`.
- Name things by function, not by their consumer.
- Subagents run only the tests their change touches; the orchestrator runs the full suite once at the end.

## Code standard

- TypeScript `strict` and `noUncheckedIndexedAccess`. No `any`, no `as` casts on data: parse with zod.
- Import zod only through `src/lib/zod.ts` (it turns off zod's JIT, which the CSP forbids; a lint rule enforces it).
- UI text in English, identifiers and code comments in English. No gendered pronouns in text.
- No hacks. Add an abstraction only when it is needed. One responsibility per file.
- Prefer established packages over hand-written code (ADR-07).
- Errors are shown to the user, never swallowed. Never show `error.message`.

## Commands

If node comes from nvm: `export PATH=~/.nvm/versions/node/v24.16.0/bin:$PATH`.

| Command                    | Purpose                                               |
| -------------------------- | ----------------------------------------------------- |
| `npm run check`            | typecheck, lint, format check, unit/component tests   |
| `npm test`                 | unit tests only                                       |
| `npm run test:e2e`         | Playwright system tests (builds, then `vite preview`) |
| `npm run dev`              | dev server (`http://localhost:5173/inkless-studio/`)  |
| `npm run build`            | production build into `dist/`                         |
| `npm run icons`            | regenerate PNG icons from `icons/*.svg`               |
| `npx prettier --write <f>` | format                                                |

Use `.tmp/` (git-ignored) for scratch files. Deploys happen from `main` through GitHub Actions (`deploy.yml`).

## Traps

- zod only via `src/lib/zod.ts`.
- Unit tests run on a pinned clock (`TEST_NOW` in `src/test/setup.ts`, only `Date` is faked); never compute expectations from the real time.
- The app lives under `/inkless-studio/`: use `import.meta.env.BASE_URL`, never absolute `/` paths. The service worker has its own `BASE` constant (`sw/sw.ts`), kept equal to `base` in `vite.config.ts`.
- The Content-Security-Policy is a meta tag in `index.html` (no `eval`, no external hosts); `vite.config.ts` relaxes it in dev only.
- The update flow (`src/lib/appUpdate.ts`) must not reload silently while the document has unsaved changes: the editor sets `setUpdateBlocker`.
