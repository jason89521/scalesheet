import { NoteName, parseNoteName, spellInterval } from './notes';

export interface ChordTone {
  note: NoteName;
  /** Diatonic step 0..6 from chord root (0=R, 1=2/9, 2=3, 3=4/11, 4=5, 5=6/13, 6=7) */
  letterStep: number;
  /** Semitone offset 0..11 from chord root */
  semitoneOffset: number;
  role: 'root' | 'third' | 'fifth' | 'seventh' | 'tension';
}

export interface ParsedChord {
  raw: string;
  root: NoteName;
  bass?: NoteName;
  qualityText: string;
  tones: ChordTone[];
}

/**
 * Parses jazz/pop chord symbols like Em7b5, A7b9, Bbmaj7, G7#11, Cm(maj7), F#dim7, C7alt, Dm7/G.
 */
export function parseChord(input: string): ParsedChord | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const normalized = trimmed.replace(/♯/g, '#').replace(/♭/g, 'b');

  // Split optional slash bass (ignore 6/9 which is not a slash chord)
  let mainPart = normalized;
  let bass: NoteName | undefined;
  const slashMatch = normalized.match(/^(.+?)\/([A-Ga-g][b#]?)$/);
  if (slashMatch) {
    mainPart = slashMatch[1];
    const parsedBass = parseNoteName(slashMatch[2]);
    if (!parsedBass) return null;
    bass = parsedBass;
  }

  const rootMatch = mainPart.match(/^([A-Ga-g])(bb|##|b|#)?(.*)$/);
  if (!rootMatch) return null;

  const root = parseNoteName(`${rootMatch[1]}${rootMatch[2] ?? ''}`);
  if (!root) return null;

  const rest = rootMatch[3].trim();
  const q = rest.replace(/[()]/g, '');

  // Default triad: major (1, 3, 5)
  let thirdSemi: number | null = 4; // major 3rd
  let fifthSemi: number | null = 7; // perfect 5th
  let seventhSemi: number | null = null;
  let fourthSemi: number | null = null;
  let secondSemi: number | null = null;
  let sixthSemi: number | null = null;

  // Detect base quality (note: uppercase M = Major, lowercase m = minor — case-sensitive!)
  const isHalfDim = /^ø7?$|^m7b5|^min7b5|^-7b5/i.test(q);
  const isDim7 = /^(dim7|°7|o7)/i.test(q);
  const isDim = !isDim7 && /^(dim|°|o)(?!\w)/i.test(q);
  const isMinMaj = /^(m|min|-)(maj|M|Δ|ma)/.test(q);
  const isMaj = /^(maj|ma|Δ)|^M(?!in)/.test(q);
  const isMinor = !isHalfDim && !isMinMaj && !isMaj && /^(m|min|-)/.test(q);
  const isAug = /^(aug|\+)/i.test(q);
  const isSus4 = /sus4|sus(?!2)/i.test(q);
  const isSus2 = /sus2/i.test(q);
  const isAlt = /alt/i.test(q);

  if (isHalfDim) {
    thirdSemi = 3;
    fifthSemi = 6;
    seventhSemi = 10;
  } else if (isDim7) {
    thirdSemi = 3;
    fifthSemi = 6;
    seventhSemi = 9;
  } else if (isDim) {
    thirdSemi = 3;
    fifthSemi = 6;
  } else if (isMinMaj) {
    thirdSemi = 3;
    fifthSemi = 7;
    seventhSemi = 11;
  } else if (isMinor) {
    thirdSemi = 3;
    fifthSemi = 7;
  } else if (isAug) {
    thirdSemi = 4;
    fifthSemi = 8;
  }

  if (isSus4) {
    thirdSemi = null;
    fourthSemi = 5;
  } else if (isSus2) {
    thirdSemi = null;
    secondSemi = 2;
  }

  // Seventh / 6th detection (when not already set by half-dim/dim7/minMaj)
  if (seventhSemi === null) {
    if (isMaj && /(7|9|11|13)/.test(q)) {
      seventhSemi = 11;
    } else if (/^Δ$/.test(q)) {
      seventhSemi = 11;
    } else if (/maj7|M7|Δ7|ma7/.test(q)) {
      seventhSemi = 11;
    } else if (/(7|9|11|13)/.test(q) && !/6\/9|69/.test(q)) {
      seventhSemi = 10;
    }
  }

  if (/6\/9|69/.test(q)) {
    sixthSemi = 9;
    secondSemi = 2;
  } else if (/(^|[^b#1])6(?!\d)/.test(q) && seventhSemi === null) {
    sixthSemi = 9;
  }

  // Fifth alterations
  if (/b5|-5/.test(q)) {
    fifthSemi = 6;
  } else if (/#5|\+5|\+7/.test(q)) {
    fifthSemi = 8;
  }

  // Tensions (explicit b9, #9, 9, #11, 11, b13, 13)
  const extraTensions: Array<{ letterStep: number; semitoneOffset: number }> = [];

  if (isAlt) {
    // Altered dominant: b9, b5/#11, b13 (keep 1, 3, b7, plus altered tensions)
    fifthSemi = 6; // b5
    extraTensions.push({ letterStep: 1, semitoneOffset: 1 }); // b9
    extraTensions.push({ letterStep: 5, semitoneOffset: 8 }); // b13
  } else {
    if (/b9|-9/.test(q)) {
      extraTensions.push({ letterStep: 1, semitoneOffset: 1 });
    } else if (/#9|\+9/.test(q)) {
      extraTensions.push({ letterStep: 1, semitoneOffset: 3 });
    } else if (/(^|[^b#1])9(?!\d)/.test(q) && secondSemi === null) {
      extraTensions.push({ letterStep: 1, semitoneOffset: 2 });
    }

    if (/#11|\+11/.test(q)) {
      extraTensions.push({ letterStep: 3, semitoneOffset: 6 });
    } else if (/(^|[^b#])11/.test(q) && fourthSemi === null) {
      extraTensions.push({ letterStep: 3, semitoneOffset: 5 });
    }

    if (/b13|-13/.test(q)) {
      extraTensions.push({ letterStep: 5, semitoneOffset: 8 });
    } else if (/(^|[^b#])13/.test(q) && sixthSemi === null) {
      extraTensions.push({ letterStep: 5, semitoneOffset: 9 });
    }
  }

  // Validate that the remaining quality text doesn't contain unrecognized garbage
  const validPattern =
    /^(\s|maj|ma|min|m|M|Δ|dim|aug|sus2|sus4|sus|alt|add|ø|°|o|[0-9]|b|#|\+|-|\/|\(|\))*$/;
  if (!validPattern.test(rest)) {
    return null;
  }

  const tones: ChordTone[] = [
    {
      note: root,
      letterStep: 0,
      semitoneOffset: 0,
      role: 'root',
    },
  ];

  if (secondSemi !== null) {
    tones.push({
      note: spellInterval(root, 1, secondSemi),
      letterStep: 1,
      semitoneOffset: secondSemi,
      role: 'tension',
    });
  }
  if (thirdSemi !== null) {
    tones.push({
      note: spellInterval(root, 2, thirdSemi),
      letterStep: 2,
      semitoneOffset: thirdSemi,
      role: 'third',
    });
  }
  if (fourthSemi !== null) {
    tones.push({
      note: spellInterval(root, 3, fourthSemi),
      letterStep: 3,
      semitoneOffset: fourthSemi,
      role: 'tension',
    });
  }
  if (fifthSemi !== null) {
    tones.push({
      note: spellInterval(root, 4, fifthSemi),
      letterStep: 4,
      semitoneOffset: fifthSemi,
      role: 'fifth',
    });
  }
  if (sixthSemi !== null) {
    tones.push({
      note: spellInterval(root, 5, sixthSemi),
      letterStep: 5,
      semitoneOffset: sixthSemi,
      role: 'tension',
    });
  }
  if (seventhSemi !== null) {
    tones.push({
      note: spellInterval(root, 6, seventhSemi),
      letterStep: 6,
      semitoneOffset: seventhSemi,
      role: 'seventh',
    });
  }

  for (const t of extraTensions) {
    // Avoid duplicating a letterStep already present (e.g., from sus/6)
    if (!tones.some((existing) => existing.letterStep === t.letterStep)) {
      tones.push({
        note: spellInterval(root, t.letterStep, t.semitoneOffset),
        letterStep: t.letterStep,
        semitoneOffset: t.semitoneOffset,
        role: 'tension',
      });
    }
  }

  return {
    raw: trimmed,
    root,
    bass,
    qualityText: rest,
    tones,
  };
}
