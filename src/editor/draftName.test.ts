import { describe, expect, it } from 'vitest';
import { createDocumentContent, createTextElement } from './factories';
import { suggestedDesignName } from './draftName';

const content = createDocumentContent({ kind: 'strip', lengthDots: 480 }, 'Strip 3');

describe('suggestedDesignName', () => {
  it('uses the first line of the first visible text', () => {
    const hidden = {
      ...createTextElement({ width: 384, height: 480 }),
      text: 'Secret',
      hidden: true,
    };
    const blank = { ...createTextElement({ width: 384, height: 480 }), text: '  \n ' };
    const name = { ...createTextElement({ width: 384, height: 480 }), text: '\n  Janne \nBerg' };
    expect(suggestedDesignName({ ...content, elements: [hidden, blank, name] }, 'Strip 3')).toBe(
      'Janne',
    );
  });

  it('keeps the current name when there is no text', () => {
    expect(suggestedDesignName(content, 'Strip 3')).toBe('Strip 3');
  });

  it('cuts a long text to the name limit', () => {
    const long = { ...createTextElement({ width: 384, height: 480 }), text: 'x'.repeat(300) };
    expect(suggestedDesignName({ ...content, elements: [long] }, 'Strip 3')).toHaveLength(100);
  });

  it('keeps a name the user gave the design over its first text', () => {
    const text = { ...createTextElement({ width: 384, height: 480 }), text: 'Janne' };
    const renamed = { ...content, name: 'Name tags', elements: [text] };
    expect(suggestedDesignName(renamed, 'Strip 3')).toBe('Name tags');
  });
});
