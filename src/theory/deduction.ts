import { parseChord, ParsedChord } from './chordParser';
import {
  formatDegreeLabel,
  formatNoteName,
  getBassClefStartOctave,
  getMajorScale,
  LETTERS,
  MajorKeyName,
  NoteName,
  noteSemitone,
  PitchedNote,
} from './notes';

export interface DeductionColumn {
  /** Index from 0..N-1 across the staff */
  index: number;
  /** Note from Layer 1 (song's diatonic key scale, cols 0..6) if present */
  keyNote: PitchedNote | null;
  /** Note from Layer 2 (chord-root octave scale, cols startIdx..startIdx+7) if present */
  chordNote: PitchedNote | null;
  /** True when both layers occupy this column with the same letter but different accidentals (e.g. F and F#) */
  isStacked: boolean;
  /** Notes to render on the staff at this column (1 note normally, 2 notes stacked vertically when isStacked) */
  staffNotes: PitchedNote[];
  /** Display note name(s) below the staff (e.g. "F / F#" or "C") */
  noteLabel: string;
  /** Row 1: Degree(s) relative to the song's key tonic (e.g. "4 / #4", "R", "#4") */
  keyDegreeLabel: string;
  /** Row 2: Interval relative to the chord root (only present in chord scale span, e.g. "R", "b2", "b3") */
  chordDegreeLabel: string | null;
  /** Whether this column's chord note is one of the chord's explicit tones (R, 3, 5, 7, tension) */
  isChordTone: boolean;
  /** Whether this column is the chord root (start or octave end) */
  isChordRoot: boolean;
}

export interface DeductionResult {
  key: MajorKeyName;
  chord: ParsedChord;
  /** Starting column index of the chord root (0..6) */
  chordStartIndex: number;
  columns: DeductionColumn[];
}

function getKeyDegreeForNote(keyTonic: NoteName, note: NoteName): string {
  const tonicIdx = LETTERS.indexOf(keyTonic.letter);
  const noteIdx = LETTERS.indexOf(note.letter);
  const letterStep = (noteIdx - tonicIdx + 7) % 7;
  const semiOffset = (noteSemitone(note) - noteSemitone(keyTonic) + 12) % 12;
  return formatDegreeLabel(letterStep, semiOffset);
}

/**
 * Generates the two-layer overlaid scale deduction staff for a chord in a given Major key:
 * - Layer 1: 7 diatonic notes of the song's key (1st octave)
 * - Layer 2: 8 notes from the chord root up to its octave, replacing any diatonic letter
 *   that conflicts with the chord's tones (R, 3, 5, 7, and explicit tensions).
 * - Overlap: When both layers have the same letter with different accidentals, stack them!
 * - Extension beyond Layer 1: Only Layer 2 is shown (replaced notes, no stale diatonic note).
 */
export function buildScaleDeduction(
  key: MajorKeyName,
  chordSymbol: string
): DeductionResult | null {
  const chord = parseChord(chordSymbol);
  if (!chord) return null;

  const keyScale = getMajorScale(key);
  const keyTonic = keyScale[0];
  const baseOctave = getBassClefStartOctave(key);

  // Assign octaves to Layer 1 (7 notes ascending from keyTonic at baseOctave)
  const layer1: PitchedNote[] = [];
  let currentOctave = baseOctave;
  let prevLetterIdx = -1;
  for (let i = 0; i < 7; i++) {
    const note = keyScale[i];
    const letterIdx = LETTERS.indexOf(note.letter);
    if (prevLetterIdx !== -1 && letterIdx < prevLetterIdx) {
      currentOctave += 1;
    }
    layer1.push({ ...note, octave: currentOctave });
    prevLetterIdx = letterIdx;
  }

  // Locate where the chord root's letter sits in Layer 1 (0..6)
  const chordStartIndex = layer1.findIndex((n) => n.letter === chord.root.letter);
  if (chordStartIndex === -1) return null;

  // Build map of chord tones by letter for Layer 2 replacement
  const chordToneByLetter = new Map<string, NoteName>();
  for (const tone of chord.tones) {
    if (!chordToneByLetter.has(tone.note.letter)) {
      chordToneByLetter.set(tone.note.letter, tone.note);
    }
  }

  // Build Layer 2 (8 notes from chord root to chord root + 1 octave)
  const layer2: Array<{
    note: PitchedNote;
    chordDegree: string;
    isChordTone: boolean;
  }> = [];

  for (let step = 0; step < 8; step++) {
    const keyIdx = (chordStartIndex + step) % 7;
    const octaveBump = Math.floor((chordStartIndex + step) / 7);
    const baseNote = layer1[keyIdx];
    const replacement = chordToneByLetter.get(baseNote.letter);

    const note: PitchedNote = {
      letter: baseNote.letter,
      accidental: replacement ? replacement.accidental : baseNote.accidental,
      octave: baseNote.octave + octaveBump,
    };

    const semiOffset = (noteSemitone(note) - noteSemitone(chord.root) + 12) % 12;
    const chordDegree = step === 7 ? 'R' : formatDegreeLabel(step, semiOffset);

    layer2.push({
      note,
      chordDegree,
      isChordTone: Boolean(replacement),
    });
  }

  // Merge Layer 1 (0..6) and Layer 2 (chordStartIndex..chordStartIndex+7)
  const totalCols = Math.max(7, chordStartIndex + 8);
  const columns: DeductionColumn[] = [];

  for (let col = 0; col < totalCols; col++) {
    const l1 = col < 7 ? layer1[col] : null;
    const l2Idx = col - chordStartIndex;
    const l2 = l2Idx >= 0 && l2Idx < 8 ? layer2[l2Idx] : null;

    if (l1 && !l2) {
      columns.push({
        index: col,
        keyNote: l1,
        chordNote: null,
        isStacked: false,
        staffNotes: [l1],
        noteLabel: formatNoteName(l1),
        keyDegreeLabel: getKeyDegreeForNote(keyTonic, l1),
        chordDegreeLabel: null,
        isChordTone: false,
        isChordRoot: false,
      });
    } else if (!l1 && l2) {
      columns.push({
        index: col,
        keyNote: null,
        chordNote: l2.note,
        isStacked: false,
        staffNotes: [l2.note],
        noteLabel: formatNoteName(l2.note),
        keyDegreeLabel: getKeyDegreeForNote(keyTonic, l2.note),
        chordDegreeLabel: l2.chordDegree,
        isChordTone: l2.isChordTone,
        isChordRoot: l2Idx === 0 || l2Idx === 7,
      });
    } else if (l1 && l2) {
      const samePitch = l1.accidental === l2.note.accidental;
      if (samePitch) {
        columns.push({
          index: col,
          keyNote: l1,
          chordNote: l2.note,
          isStacked: false,
          staffNotes: [l1],
          noteLabel: formatNoteName(l1),
          keyDegreeLabel: getKeyDegreeForNote(keyTonic, l1),
          chordDegreeLabel: l2.chordDegree,
          isChordTone: l2.isChordTone,
          isChordRoot: l2Idx === 0 || l2Idx === 7,
        });
      } else {
        // Stacked! Put lower pitch first for clean VexFlow rendering
        const sortedStaffNotes =
          l1.accidental < l2.note.accidental ? [l1, l2.note] : [l2.note, l1];
        const keyDeg1 = getKeyDegreeForNote(keyTonic, l1);
        const keyDeg2 = getKeyDegreeForNote(keyTonic, l2.note);
        columns.push({
          index: col,
          keyNote: l1,
          chordNote: l2.note,
          isStacked: true,
          staffNotes: sortedStaffNotes,
          noteLabel: `${formatNoteName(l1)} / ${formatNoteName(l2.note)}`,
          keyDegreeLabel: `${keyDeg1} / ${keyDeg2}`,
          chordDegreeLabel: l2.chordDegree,
          isChordTone: l2.isChordTone,
          isChordRoot: l2Idx === 0 || l2Idx === 7,
        });
      }
    }
  }

  return {
    key,
    chord,
    chordStartIndex,
    columns,
  };
}
