import { describe, expect, it } from 'vitest';
import {
  TEMPLATE_CATEGORIES,
  templateSchema,
  type DocElement,
  type Template,
} from '../document/schema';
import { buildQrPayload } from '../features/qr/payload';
import { dotsPerModule, estimateModuleCount, scanVerdict } from '../features/qr/scannability';
import { FONT_CATALOGUE, type FontCategory } from '../fonts/catalogue';
import { formatForProfile, pageSizeDots } from '../media/geometry';
import { BUNDLED_FONT_IDS } from '../fonts/bundledFonts';
import { templatesFor } from './index';
import type { TemplateLocale } from './locale';
import { profileById } from './profiles';

const LOCALES: readonly TemplateLocale[] = ['sv', 'en'];
const TEMPLATES = templatesFor('en');
const CASES = LOCALES.flatMap((locale) =>
  templatesFor(locale).map((template) => [`${locale}/${template.id}`, template] as const),
);

/** Average glyph width per em, deliberately generous, to catch text that would wrap. */
const GLYPH_WIDTH: Record<FontCategory, number> = {
  sans: 0.58,
  serif: 0.58,
  mono: 0.6,
  handwriting: 0.45,
  display: 0.43,
  pixel: 0.4,
};

function fontCategory(family: string): FontCategory {
  const font = FONT_CATALOGUE.find((entry) => entry.family === family);
  if (!font) throw new Error(`Unknown font ${family}`);
  return font.category;
}

/** Bounding box of an element in dots; text height assumes one line per line break. */
function extent(element: DocElement): { left: number; top: number; right: number; bottom: number } {
  const { x, y } = element;
  switch (element.type) {
    case 'text': {
      const lines = element.text.split('\n');
      const height = lines.length * element.fontSize * element.lineHeight + 2 * element.padding;
      return { left: x, top: y, right: x + element.width, bottom: y + height };
    }
    case 'qr':
    case 'symbol':
      return { left: x, top: y, right: x + element.size, bottom: y + element.size };
    case 'shape':
    case 'image':
      return { left: x, top: y, right: x + element.width, bottom: y + element.height };
    case 'line':
      return {
        left: Math.min(x, x + element.dx),
        top: Math.min(y, y + element.dy),
        right: Math.max(x, x + element.dx),
        bottom: Math.max(y, y + element.dy),
      };
  }
}

describe('TEMPLATES', () => {
  it('has unique ids, the same in both languages', () => {
    const ids = TEMPLATES.map((template) => template.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(28);
    expect(templatesFor('sv').map((template) => template.id)).toEqual(ids);
  });

  it('has the same layout in both languages, only the texts differ', () => {
    const strip = (template: Template) =>
      JSON.stringify(template, (key, value: unknown) =>
        key === 'text' ||
        (key === 'content' && typeof value === 'object' && value !== null && 'kind' in value)
          ? undefined
          : value,
      );
    const swedish = templatesFor('sv');
    TEMPLATES.forEach((template, index) => {
      const other = swedish[index];
      if (other === undefined) throw new Error('Missing Swedish template');
      expect(other.name, template.id).toBe(template.name);
      expect(other.description).toBe(template.description);
      expect(other.category).toBe(template.category);
      // Only the birthday banner sets its headline in another size and position.
      if (template.id !== 'birthday-banner')
        expect(strip(other), template.id).toBe(strip(template));
    });
  });

  it('covers every category except possibly photos', () => {
    const categories = new Set(TEMPLATES.map((template) => template.category));
    for (const category of TEMPLATE_CATEGORIES) {
      if (category !== 'photos') expect(categories.has(category), category).toBe(true);
    }
  });

  it('has Swedish text that differs from the English text in the new templates', () => {
    const texts = (locale: TemplateLocale, id: string) =>
      templatesFor(locale)
        .find((template) => template.id === id)
        ?.content.elements.flatMap((element) => (element.type === 'text' ? [element.text] : []));
    for (const id of [
      'spice-jar',
      'pantry-jar',
      'leftovers',
      'opened-on',
      'moving-box',
      'fragile',
      'gift-tag',
      'freshly-baked',
    ]) {
      expect(texts('sv', id), id).not.toEqual(texts('en', id));
    }
    expect(texts('sv', 'pantry-jar')).toContain('BÄST FÖRE __ / __');
    expect(texts('en', 'pantry-jar')).toContain('BEST BEFORE __ / __');
  });

  it('covers strips, a banner and labels of every paper', () => {
    const kinds = TEMPLATES.map((template) => template.content.format.kind);
    expect(kinds).toContain('banner');
    expect(kinds).toContain('strip');
    const papers = new Set(
      TEMPLATES.flatMap((template) =>
        template.content.format.kind === 'label' ? [template.content.format.mediaProfileId] : [],
      ),
    );
    expect(papers).toEqual(
      new Set([
        'sticker-57x25',
        'sticker-57x30',
        'sticker-50x30',
        'sticker-40x30',
        'sticker-round-30',
        'sticker-round-40',
      ]),
    );
  });

  describe.each(CASES)('%s', (_id, template: Template) => {
    it('parses with the template schema', () => {
      expect(templateSchema.parse(template)).toEqual(template);
    });

    it('has unique element ids and a name for every element', () => {
      const ids = template.content.elements.map((element) => element.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const element of template.content.elements) expect(element.name.trim()).not.toBe('');
    });

    it('only uses bundled fonts, at least 18 dots tall', () => {
      const bundled = FONT_CATALOGUE.filter((font) => BUNDLED_FONT_IDS.includes(font.id)).map(
        (font) => font.family,
      );
      for (const element of template.content.elements) {
        if (element.type !== 'text') continue;
        expect(bundled, element.fontFamily).toContain(element.fontFamily);
        expect(element.fontSize).toBeGreaterThanOrEqual(18);
      }
    });

    it('has no hairlines and draws symbols and lines in black', () => {
      for (const element of template.content.elements) {
        if (element.type === 'line')
          expect(element.strokeWidth, element.id).toBeGreaterThanOrEqual(2);
        if (element.type === 'symbol') {
          expect(element.ink).toBe('black');
          expect(
            element.strokeWidth * (element.size / element.viewBox),
            element.id,
          ).toBeGreaterThanOrEqual(3);
        }
      }
    });

    it('keeps round stickers inside the circle', () => {
      const { format } = template.content;
      if (format.kind !== 'label' || format.shape !== 'circle') return;
      const { width } = pageSizeDots(format);
      const radius = width / 2 - 4;
      for (const element of template.content.elements) {
        if (element.type === 'shape' || element.type === 'line') continue;
        const box = extent(element);
        for (const x of [box.left, box.right]) {
          for (const y of [box.top, box.bottom]) {
            expect(Math.hypot(x - width / 2, y - width / 2), element.id).toBeLessThanOrEqual(
              radius,
            );
          }
        }
      }
    });

    it('keeps every element inside the page', () => {
      const page = pageSizeDots(template.content.format);
      for (const element of template.content.elements) {
        const box = extent(element);
        const where = `${template.id}/${element.id}`;
        expect(box.left, where).toBeGreaterThanOrEqual(0);
        expect(box.top, where).toBeGreaterThanOrEqual(0);
        expect(box.right, where).toBeLessThanOrEqual(page.width);
        expect(box.bottom, where).toBeLessThanOrEqual(page.height);
      }
    });

    it('keeps text on its line instead of wrapping', () => {
      for (const element of template.content.elements) {
        if (element.type !== 'text') continue;
        const longest = Math.max(...element.text.split('\n').map((text) => text.length));
        const estimate =
          longest *
            (element.fontSize * GLYPH_WIDTH[fontCategory(element.fontFamily)] +
              element.letterSpacing) +
          2 * element.padding;
        expect(estimate, `${template.id}/${element.id}`).toBeLessThanOrEqual(element.width);
      }
    });

    it('keeps labels inside the printable band', () => {
      const { format } = template.content;
      if (format.kind !== 'label') return;
      const labelWidth = pageSizeDots(format).width;
      const left = Math.max(0, (labelWidth - 384) / 2);
      const right = Math.min(labelWidth, left + 384);
      for (const element of template.content.elements) {
        const box = extent(element);
        expect(box.left, element.id).toBeGreaterThanOrEqual(left);
        expect(box.right, element.id).toBeLessThanOrEqual(right);
      }
    });

    it('uses a QR code that scans at its size', () => {
      for (const element of template.content.elements) {
        if (element.type !== 'qr') continue;
        const payload = buildQrPayload(element.content);
        const modules = estimateModuleCount(payload, element.style.errorCorrection);
        const verdict = scanVerdict(dotsPerModule(element.size, modules, element.style.margin));
        expect(verdict).not.toBe('too-small');
      }
    });
  });

  it('snapshots the media profile in every label template', () => {
    for (const template of TEMPLATES) {
      const { format } = template.content;
      if (format.kind !== 'label') continue;
      expect(format).toEqual(formatForProfile(profileById(format.mediaProfileId)));
    }
  });

  it('puts the intended paper under some label templates', () => {
    const papers = Object.fromEntries(
      TEMPLATES.flatMap((template) =>
        template.content.format.kind === 'label'
          ? [[template.id, template.content.format.mediaProfileId]]
          : [],
      ),
    );
    expect(papers).toMatchObject({
      'freezer-label': 'sticker-57x25',
      'address-label': 'sticker-57x30',
      'name-tag': 'sticker-50x30',
      'jam-sticker': 'sticker-round-40',
      'spice-jar': 'sticker-round-30',
      'opened-on': 'sticker-40x30',
    });
  });

  it('has a QR code in the Wi-Fi card that encodes its network', () => {
    const wifi = TEMPLATES.find((template) => template.id === 'wifi-card');
    const qr = wifi?.content.elements.find((element) => element.type === 'qr');
    expect(qr?.type === 'qr' && buildQrPayload(qr.content)).toBe(
      'WIFI:T:WPA;S:MyNetwork;P:change-me-123;H:false;;',
    );
  });

  it('has a contact QR code that encodes the name, phone and email shown beside it', () => {
    const card = templatesFor('sv').find((template) => template.id === 'contact-card');
    const qr = card?.content.elements.find((element) => element.type === 'qr');
    const payload = qr?.type === 'qr' ? buildQrPayload(qr.content) : '';
    expect(payload).toContain('FN:Alva Berg');
    expect(payload).toContain('TEL:070-174 06 05');
    expect(payload).toContain('EMAIL:alva@example.com');
  });
});
