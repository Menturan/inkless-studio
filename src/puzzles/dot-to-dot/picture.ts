/** A point in the picture's 0..1 square (y grows downwards). */
export type PicturePoint = readonly [number, number];

export interface DotPicture {
  id: string;
  /** English UI name, e.g. "Airplane". */
  name: string;
  /** Printed above the picture when the heading is the default, in the print language. */
  printedName: { sv: string; en: string };
  /** The closed outline, clockwise from its top point, densely sampled (the last point joins the first). */
  outline: readonly PicturePoint[];
  /** Extra strokes (eyes, veins, stems) printed as-is; each is an open polyline. */
  details: readonly (readonly PicturePoint[])[];
}
