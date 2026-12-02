/** A curated picture: bitmaps by grid size, rows as strings of "#" (filled) and "." (empty). */
export interface NonogramPicture {
  id: string;
  /** English UI name. */
  name: string;
  /** Printed names (they give the picture away, so only the answers part shows them). */
  sv: string;
  en: string;
  bitmaps: Partial<Record<10 | 15, readonly string[]>>;
}
