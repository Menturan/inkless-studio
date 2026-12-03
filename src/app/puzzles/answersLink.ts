import { qrVersionFor } from '../../features/qr/scannability';
import { z } from '../../lib/zod';
import { normalizePuzzleCode } from '../../puzzles/code';
import type { PrintLocale } from '../../puzzles/types';
import { puzzleAnswersPath } from '../routes';
import { availablePuzzle, type AvailablePuzzle } from './availablePuzzles';

/** Highest QR version (at error correction M) the strip prints: bigger codes would not scan well. */
export const MAX_ANSWERS_QR_VERSION = 13;
const ANSWERS_QR_LEVEL = 'M';

/** What the link of a printed puzzle carries: enough to make the same puzzle again. */
export interface AnswersPayload {
  code: string;
  locale: PrintLocale;
  heading: string;
  settings: unknown;
}

const wireSchema = z.object({
  v: z.literal(1),
  c: z.string(),
  l: z.enum(['sv', 'en']),
  h: z.string().optional(),
  s: z.unknown(),
});

function toBase64Url(text: string): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function fromBase64Url(encoded: string): string | null {
  if (!/^[A-Za-z0-9_-]*$/.test(encoded) || encoded.length % 4 === 1) return null;
  try {
    const binary = atob(encoded.replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/**
 * The link the QR code on the strip holds, or null when it needs a QR version above
 * `MAX_ANSWERS_QR_VERSION`. The payload sits after the `#`, so it never reaches a server.
 */
export function buildAnswersLink(kind: string, payload: AnswersPayload): string | null {
  const wire = {
    v: 1,
    c: payload.code,
    l: payload.locale,
    ...(payload.heading.trim() === '' ? {} : { h: payload.heading }),
    s: payload.settings,
  };
  const base = `${location.origin}${import.meta.env.BASE_URL}`;
  const link = `${base}#${puzzleAnswersPath(kind)}?p=${toBase64Url(JSON.stringify(wire))}`;
  try {
    return qrVersionFor(link, ANSWERS_QR_LEVEL) > MAX_ANSWERS_QR_VERSION ? null : link;
  } catch {
    return null;
  }
}

export interface ParsedAnswersLink {
  entry: AvailablePuzzle;
  payload: AnswersPayload;
}

/** The kind and payload of a link, or null when the kind or anything in the payload is not valid. */
export function parseAnswersPayload(kind: string, encoded: string): ParsedAnswersLink | null {
  const entry = availablePuzzle(kind);
  if (entry === undefined) return null;
  const text = fromBase64Url(encoded);
  if (text === null) return null;
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  const wire = wireSchema.safeParse(json);
  if (!wire.success) return null;
  const code = normalizePuzzleCode(wire.data.c);
  if (code === null) return null;
  return {
    entry,
    payload: {
      code,
      locale: wire.data.l,
      heading: wire.data.h ?? '',
      settings: entry.puzzle.parseSettings(wire.data.s),
    },
  };
}
