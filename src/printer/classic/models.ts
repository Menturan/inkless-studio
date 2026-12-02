/** How one classic model wants to be driven. */
export interface ModelProfile {
  /**
   * Move paper by sending blank rows instead of the A1 feed command, which is unreliable on the
   * MX series (NaitLee/Cat-Printer's "problem_feeding").
   */
  feedWithBlankRows: boolean;
  /** Prefix the job's first status frame with 0x12 (GB03, Cat-Printer's "is_new_kind"). */
  newStartPacket: boolean;
  /** Pause after each raster row, so the printer's buffer keeps up. */
  rowDelayMs: number;
}

const DEFAULT_ROW_DELAY_MS = 10;

const BLANK_ROW_FEED = { feedWithBlankRows: true, newStartPacket: false };
const NATIVE_FEED = { feedWithBlankRows: false, newStartPacket: false };

/** By advertised name: exact match first, then the longest matching prefix. */
const PROFILES: Record<string, Omit<ModelProfile, 'rowDelayMs'>> = {
  GB01: NATIVE_FEED,
  GB02: NATIVE_FEED,
  GB03: { feedWithBlankRows: false, newStartPacket: true },
  GT01: NATIVE_FEED,
  YT01: NATIVE_FEED,
  MX05: BLANK_ROW_FEED,
  MX06: BLANK_ROW_FEED,
  MX08: BLANK_ROW_FEED,
  MX09: BLANK_ROW_FEED,
  MX10: BLANK_ROW_FEED,
  MX11: BLANK_ROW_FEED,
  MX12: BLANK_ROW_FEED,
  MX13: BLANK_ROW_FEED,
  MXTP: BLANK_ROW_FEED,
  MXW009: BLANK_ROW_FEED,
  MXW010: BLANK_ROW_FEED,
};

/** Unknown models get the cautious choice: blank rows always move the paper. */
const FALLBACK = BLANK_ROW_FEED;

export function profileFor(name: string | undefined): ModelProfile {
  const base = (() => {
    if (name === undefined) return FALLBACK;
    const exact = PROFILES[name];
    if (exact) return exact;
    const prefix = Object.keys(PROFILES)
      .filter((key) => name.startsWith(key))
      .sort((a, b) => b.length - a.length)[0];
    return (prefix === undefined ? undefined : PROFILES[prefix]) ?? FALLBACK;
  })();
  return { ...base, rowDelayMs: DEFAULT_ROW_DELAY_MS };
}
