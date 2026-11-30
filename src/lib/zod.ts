import { z } from 'zod';

/**
 * Zod compiles faster parsers with `new Function`. The Content-Security-Policy forbids `eval`
 * (`script-src` has no `unsafe-eval`), and merely probing for it is reported as a policy
 * violation even though the probe is caught. So zod is told not to. Every schema in the app
 * is built from this module's `z` (a lint rule enforces it), which guarantees that this runs
 * before any schema is created, whatever order the bundler puts the chunks in.
 */
z.config({ jitless: true });

export { z };
