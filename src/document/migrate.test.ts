import { describe, expect, it } from 'vitest';
import { makeContent, makeDocument } from '../storage/testFixtures';
import {
  InvalidDocumentError,
  UnsupportedDocumentVersionError,
  migrateDocument,
  migrateDocumentContent,
} from './migrate';
import { documentContentSchema } from './schema';

describe('migrate', () => {
  it('the fixture is a valid document content', () => {
    expect(documentContentSchema.safeParse(makeContent()).success).toBe(true);
  });

  it('accepts a valid v1 document', () => {
    const doc = makeDocument();
    expect(migrateDocument(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
  });

  it('drops identity keys when reading content', () => {
    expect(migrateDocumentContent(makeDocument())).toEqual(makeContent());
  });

  it('reports invalid documents with zod issues', () => {
    const bad = { ...makeDocument(), name: '' };
    try {
      migrateDocument(bad);
      expect.unreachable();
    } catch (error) {
      if (!(error instanceof InvalidDocumentError)) throw error;
      expect(error.issues.length).toBeGreaterThan(0);
    }
  });

  it.each([null, 'text', 42, {}, { schemaVersion: 'x' }])('rejects non-documents %j', (raw) => {
    expect(() => migrateDocument(raw)).toThrow(InvalidDocumentError);
  });

  it('rejects unknown versions', () => {
    const future = { ...makeDocument(), schemaVersion: 99 };
    expect(() => migrateDocument(future)).toThrow(UnsupportedDocumentVersionError);
    expect(() => migrateDocumentContent(future)).toThrow(UnsupportedDocumentVersionError);
    expect(() => migrateDocument({ ...makeDocument(), schemaVersion: 0 })).toThrow(
      UnsupportedDocumentVersionError,
    );
  });
});
