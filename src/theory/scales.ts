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

const BASE_SCALE_ABBREVIATIONS: ReadonlyArray<[RegExp, string]> = [
  [/\bLydian\s+Dominant\b/gi, 'Lyd b7'],
  [/\bLydian\s+Augmented\b/gi, 'Lyd Aug'],
  [/\bHalf-Whole\s+Diminished\b/gi, 'H-W Dim'],
  [/\bWhole-Half\s+Diminished\b/gi, 'W-H Dim'],
  [/\bMelodic\s+Minor\b/gi, 'Mel Min'],
  [/\bHarmonic\s+Minor\b/gi, 'Harm Min'],
  [/\bNatural\s+Minor\b/gi, 'Nat Min'],
  [/\bMajor\s+Pentatonic\b/gi, 'Maj Pent'],
  [/\bMinor\s+Pentatonic\b/gi, 'Min Pent'],
  [/\bPhrygian\s+Dominant\b/gi, 'HMP5'],
  [/\bSuper\s+Locrian\b/gi, 'Alt'],
  [/\bWhole\s+Tone\b/gi, 'W.Tone'],
  [/\bLocrian\s*♮2\b/gi, 'Loc ♮2'],
  [/\bMixolydian\b/gi, 'Mixo'],
  [/\bAltered\b/gi, 'Alt'],
  [/\bPhrygian\b/gi, 'Phryg'],
];

const ULTRA_COMPACT_MODE_ABBREVIATIONS: ReadonlyArray<[RegExp, string]> = [
  [/\bIonian\b/gi, 'Ion'],
  [/\bDorian\b/gi, 'Dor'],
  [/\bLydian\b/gi, 'Lyd'],
  [/\bAeolian\b/gi, 'Aeol'],
  [/\bLocrian\b/gi, 'Loc'],
];

/**
 * Formats a scale label for compact single-line sheet display by omitting parenthetical
 * aliases and applying common jazz abbreviations, while preserving the original text
 * if stripping parentheses would leave nothing to show.
 */
export function formatScaleForSheet(scale: string, slotCount = 1): string {
  const trimmed = scale.trim();
  if (!trimmed) return '';
  let compact = trimmed
    .replace(/\s*(?:\([^)]*\)|（[^）]*）)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!compact) {
    compact = trimmed;
  }

  for (const [pattern, replacement] of BASE_SCALE_ABBREVIATIONS) {
    compact = compact.replace(pattern, replacement);
  }

  if (slotCount >= 3) {
    for (const [pattern, replacement] of ULTRA_COMPACT_MODE_ABBREVIATIONS) {
      compact = compact.replace(pattern, replacement);
    }
  }

  return compact.replace(/\s{2,}/g, ' ').trim();
}
