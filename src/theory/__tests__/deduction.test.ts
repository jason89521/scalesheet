import { describe, expect, it } from 'vitest';
import { parseChord } from '../chordParser';
import { buildScaleDeduction } from '../deduction';
import { formatNoteName } from '../notes';

describe('parseChord', () => {
  it('parses Em7b5 with exact diatonic spelling', () => {
    const parsed = parseChord('Em7b5');
    expect(parsed).not.toBeNull();
    expect(parsed!.tones.map((t) => formatNoteName(t.note))).toEqual(['E', 'G', 'Bb', 'D']);
  });

  it('parses A7b9 with exact diatonic spelling', () => {
    const parsed = parseChord('A7b9');
    expect(parsed).not.toBeNull();
    expect(parsed!.tones.map((t) => formatNoteName(t.note))).toEqual([
      'A',
      'C#',
      'E',
      'G',
      'Bb',
    ]);
  });

  it('parses F#m7b5 with exact diatonic spelling', () => {
    const parsed = parseChord('F#m7b5');
    expect(parsed).not.toBeNull();
    expect(parsed!.tones.map((t) => formatNoteName(t.note))).toEqual(['F#', 'A', 'C', 'E']);
  });

  it('parses G7#11', () => {
    const parsed = parseChord('G7#11');
    expect(parsed).not.toBeNull();
    expect(parsed!.tones.map((t) => formatNoteName(t.note))).toEqual([
      'G',
      'B',
      'D',
      'F',
      'C#',
    ]);
  });

  it('returns null for invalid chord strings', () => {
    expect(parseChord('')).toBeNull();
    expect(parseChord('Hello')).toBeNull();
    expect(parseChord('Cxyz')).toBeNull();
  });
});

describe('buildScaleDeduction', () => {
  it('matches spec example: F#m7b5 in C Major', () => {
    const result = buildScaleDeduction('C', 'F#m7b5');
    expect(result).not.toBeNull();

    const cols = result!.columns;
    expect(cols.map((c) => c.noteLabel)).toEqual([
      'C',
      'D',
      'E',
      'F / F#',
      'G',
      'A',
      'B',
      'C',
      'D',
      'E',
      'F#',
    ]);

    // F and F# are stacked at index 3
    expect(cols[3].isStacked).toBe(true);
    expect(cols[3].staffNotes.map(formatNoteName)).toEqual(['F', 'F#']);
    expect(cols[3].keyDegreeLabel).toBe('4 / #4');

    // Extension jumps directly from E to F# (no F)
    expect(cols[10].isStacked).toBe(false);
    expect(cols[10].noteLabel).toBe('F#');
    expect(cols[10].keyDegreeLabel).toBe('#4');

    // Chord-relative intervals from F# to F# -> Locrian (R, b2, b3, 4, b5, b6, b7, R)
    expect(cols.map((c) => c.chordDegreeLabel)).toEqual([
      null,
      null,
      null,
      'R',
      'b2',
      'b3',
      '4',
      'b5',
      'b6',
      'b7',
      'R',
    ]);
  });

  it('replaces non-diatonic chord tones (3, 5, 7): A7 in Bb Major', () => {
    const result = buildScaleDeduction('Bb', 'A7');
    expect(result).not.toBeNull();

    const cols = result!.columns;
    expect(cols.map((c) => c.noteLabel)).toEqual([
      'Bb',
      'C',
      'D',
      'Eb',
      'F',
      'G',
      'A',
      'Bb',
      'C#',
      'D',
      'E',
      'F',
      'G',
      'A',
    ]);

    // From A to A: R, b2, 3, 4, 5, b6, b7, R (HMP5 / Phrygian Dominant)
    expect(cols.slice(6).map((c) => c.chordDegreeLabel)).toEqual([
      'R',
      'b2',
      '3',
      '4',
      '5',
      'b6',
      'b7',
      'R',
    ]);
  });

  it('handles Stella By Starlight bar 1: Em7b5 in Bb Major', () => {
    const result = buildScaleDeduction('Bb', 'Em7b5');
    expect(result).not.toBeNull();

    const cols = result!.columns;
    expect(cols.map((c) => c.noteLabel)).toEqual([
      'Bb',
      'C',
      'D',
      'Eb / E',
      'F',
      'G',
      'A',
      'Bb',
      'C',
      'D',
      'E',
    ]);
    expect(cols[3].isStacked).toBe(true);
    expect(cols.slice(3).map((c) => c.chordDegreeLabel)).toEqual([
      'R',
      'b2',
      'b3',
      '4',
      'b5',
      'b6',
      'b7',
      'R',
    ]);
  });

  it('handles diatonic chord: Dm7 in C Major', () => {
    const result = buildScaleDeduction('C', 'Dm7');
    expect(result).not.toBeNull();

    const cols = result!.columns;
    expect(cols.every((c) => !c.isStacked)).toBe(true);
    expect(cols.slice(1).map((c) => c.chordDegreeLabel)).toEqual([
      'R',
      '2',
      'b3',
      '4',
      '5',
      '6',
      'b7',
      'R',
    ]);
  });
});
