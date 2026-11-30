import {
  mediaProfileSchema,
  type Calibration,
  type LabelShape,
  type MediaProfile,
} from '../../media/types';

/** What the roll form edits. Numbers may be empty strings while the user is typing. */
export interface RollFormValues {
  name: string;
  kind: MediaProfile['kind'];
  widthMm: number | string;
  heightMm: number | string;
  gapMm: number | string;
  shape: LabelShape;
  cornerRadiusMm: number | string;
}

export type RollFormField = keyof RollFormValues;

export type RollFormResult =
  | { ok: true; profile: MediaProfile }
  | { ok: false; errors: Partial<Record<RollFormField, string>> };

export const NEW_ROLL_VALUES: RollFormValues = {
  name: '',
  kind: 'die-cut',
  widthMm: 57,
  heightMm: 25,
  gapMm: 3,
  shape: 'rounded',
  cornerRadiusMm: 2,
};

const FIELD_MESSAGES: Record<RollFormField, string> = {
  name: 'Give the roll a name (up to 60 characters).',
  kind: 'Choose the kind of roll.',
  widthMm: 'Width must be between 5 and 80 mm.',
  heightMm: 'Height must be between 5 and 500 mm.',
  gapMm: 'Gap must be between 0 and 30 mm.',
  shape: 'Choose a shape.',
  cornerRadiusMm: 'Corner radius must be between 0 and 40 mm.',
};

const FIELDS = Object.keys(FIELD_MESSAGES) as RollFormField[];

function isField(key: unknown): key is RollFormField {
  return FIELDS.some((field) => field === key);
}

export function valuesFromProfile(profile: MediaProfile): RollFormValues {
  return {
    name: profile.name,
    kind: profile.kind,
    widthMm: profile.widthMm,
    heightMm: profile.heightMm,
    gapMm: profile.gapMm,
    shape: profile.shape,
    cornerRadiusMm: profile.cornerRadiusMm,
  };
}

function toNumber(value: number | string): number {
  if (typeof value === 'number') return value;
  return value.trim() === '' ? Number.NaN : Number(value);
}

/**
 * Checks the form with the media profile schema. Paper that is not die-cut is always a plain
 * rectangle, and a corner radius only counts for rounded labels.
 */
export function validateRoll(
  values: RollFormValues,
  identity: { id: string; calibration: Calibration; builtIn: boolean },
): RollFormResult {
  const shape = values.kind === 'die-cut' ? values.shape : 'rect';
  const candidate = {
    id: identity.id,
    name: values.name.trim(),
    kind: values.kind,
    widthMm: toNumber(values.widthMm),
    heightMm: toNumber(values.heightMm),
    gapMm: toNumber(values.gapMm),
    shape,
    cornerRadiusMm: shape === 'rounded' ? toNumber(values.cornerRadiusMm) : 0,
    calibration: identity.calibration,
    builtIn: identity.builtIn,
  };
  const parsed = mediaProfileSchema.safeParse(candidate);
  if (parsed.success) return { ok: true, profile: parsed.data };
  const errors: Partial<Record<RollFormField, string>> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0];
    if (isField(key)) errors[key] = FIELD_MESSAGES[key];
  }
  return { ok: false, errors };
}
