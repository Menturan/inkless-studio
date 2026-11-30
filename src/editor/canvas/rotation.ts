/** Rotation as Konva reports it, folded into -180…180 so it passes the schema. */
export function normalizeRotation(degrees: number): number {
  const folded = ((((degrees + 180) % 360) + 360) % 360) - 180;
  return Math.round(folded * 100) / 100;
}
