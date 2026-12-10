export type Letter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';

export type MajorKeyName =
  | 'C'
  | 'F'
  | 'Bb'
  | 'Eb'
  | 'Ab'
  | 'Db'
  | 'Gb'
  | 'B'
  | 'E'
  | 'A'
  | 'D'
  | 'G';

export const MAJOR_KEYS: MajorKeyName[] = [
  'C',
  'F',
  'Bb',
  'Eb',
  'Ab',
  'Db',
  'Gb',
  'G',
  'D',
  'A',
  'E',
  'B',
];

export const LETTERS: Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

export const NATURAL_SEMITONE: Record<Letter, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

export interface NoteName {
  letter: Letter;
  /** -2 = bb, -1 = b, 0 = natural, +1 = #, +2 = ## */
  accidental: number;
}

export interface PitchedNote extends NoteName {
  octave: number;
}

export function accidentalToString(acc: number): string {
  if (acc === -2) return 'bb';
  if (acc === -1) return 'b';
  if (acc === 1) return '#';
  if (acc === 2) return '##';
  return '';
}

export function formatNoteName(note: NoteName): string {
  return `${note.letter}${accidentalToString(note.accidental)}`;
}

export function noteSemitone(note: NoteName): number {
  return (NATURAL_SEMITONE[note.letter] + note.accidental + 12) % 12;
}

export function toVexKey(note: PitchedNote): string {
  return `${note.letter.toLowerCase()}${accidentalToString(note.accidental)}/${note.octave}`;
}

export function parseNoteName(raw: string): NoteName | null {
  const normalized = raw.trim().replace(/♯/g, '#').replace(/♭/g, 'b');
  const match = normalized.match(/^([A-Ga-g])(bb|##|b|#)?$/);
  if (!match) return null;
  const letter = match[1].toUpperCase() as Letter;
  const accStr = match[2] ?? '';
  let accidental = 0;
  if (accStr === 'b') accidental = -1;
  else if (accStr === 'bb') accidental = -2;
  else if (accStr === '#') accidental = 1;
  else if (accStr === '##') accidental = 2;
  return { letter, accidental };
}

/**
 * Given a root note, a diatonic letter step (0..6), and a target semitone offset (0..11),
 * compute the properly spelled NoteName.
 */
export function spellInterval(root: NoteName, letterStep: number, semitoneOffset: number): NoteName {
  const rootLetterIdx = LETTERS.indexOf(root.letter);
  const targetLetter = LETTERS[(rootLetterIdx + letterStep) % 7];
  const targetSemitone = (noteSemitone(root) + semitoneOffset + 12) % 12;
  const natural = NATURAL_SEMITONE[targetLetter];
  let diff = targetSemitone - natural;
  if (diff > 6) diff -= 12;
  if (diff < -6) diff += 12;
  return { letter: targetLetter, accidental: diff };
}

const MAJOR_SCALE_SEMITONES = [0, 2, 4, 5, 7, 9, 11];

/**
 * Returns the 7 diatonic notes of a Major key in ascending order.
 */
export function getMajorScale(key: MajorKeyName): NoteName[] {
  const tonic = parseNoteName(key);
  if (!tonic) throw new Error(`Unknown major key: ${key}`);
  return MAJOR_SCALE_SEMITONES.map((semi, idx) => spellInterval(tonic, idx, semi));
}

/**
 * Comfortable Bass Clef starting octave for each Major key so 1.5 octaves sit well on the bass staff.
 * Bass staff lines are G2, B2, D3, F3, A3.
 */
export function getBassClefStartOctave(key: MajorKeyName): number {
  switch (key) {
    case 'C':
    case 'Db':
    case 'D':
    case 'Eb':
    case 'E':
      return 2;
    case 'F':
    case 'Gb':
    case 'G':
    case 'Ab':
    case 'A':
    case 'Bb':
    case 'B':
      return 2;
  }
}

/**
 * Returns a degree label (e.g. R, b2, 2, #2, b3, 3, 4, #4, b5, 5, #5, b6, 6, bb7, b7, 7)
 * given a diatonic step (0..7) and semitone offset (0..11) from a reference root.
 */
export function formatDegreeLabel(letterStep: number, semitoneOffset: number): string {
  const stepMod = letterStep % 7;
  const semi = ((semitoneOffset % 12) + 12) % 12;

  if (stepMod === 0) {
    if (semi === 0) return 'R';
    if (semi === 1) return '#1';
    if (semi === 11) return 'b1';
    return 'R';
  }

  const majorSemi = MAJOR_SCALE_SEMITONES[stepMod];
  let diff = semi - majorSemi;
  if (diff > 6) diff -= 12;
  if (diff < -6) diff += 12;

  const num = stepMod + 1;
  if (diff === 0) return `${num}`;
  if (diff === -1) return `b${num}`;
  if (diff === -2) return `bb${num}`;
  if (diff === 1) return `#${num}`;
  if (diff === 2) return `##${num}`;
  return `${num}`;
}
