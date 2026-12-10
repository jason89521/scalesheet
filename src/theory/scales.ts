export const COMMON_SCALE_SUFFIXES = [
  'Ionian (Major)',
  'Dorian',
  'Phrygian',
  'Lydian',
  'Mixolydian',
  'Aeolian (Natural Minor)',
  'Locrian',
  'Locrian ♮2',
  'Melodic Minor',
  'Lydian Dominant (Lydian b7)',
  'Altered (Super Locrian)',
  'HMP5 (Phrygian Dominant)',
  'Half-Whole Diminished',
  'Whole-Half Diminished',
  'Whole Tone',
  'Lydian Augmented',
  'Harmonic Minor',
  'Major Pentatonic',
  'Minor Pentatonic',
  'Blues',
] as const;

/**
 * Generates autocomplete suggestions prefixed with the chord's root (e.g. "E Locrian").
 */
export function getScaleSuggestions(rootName?: string): string[] {
  if (!rootName) {
    return [...COMMON_SCALE_SUFFIXES];
  }
  return COMMON_SCALE_SUFFIXES.map((s) => `${rootName} ${s}`);
}
