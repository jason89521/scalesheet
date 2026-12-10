import { createId, Measure, Sheet } from '../types/sheet';

function m1(chord: string, scale = ''): Measure {
  return {
    id: createId(),
    slots: [{ id: createId(), chord, scale }],
  };
}

function m2(c1: string, s1: string, c2: string, s2: string): Measure {
  return {
    id: createId(),
    slots: [
      { id: createId(), chord: c1, scale: s1 },
      { id: createId(), chord: c2, scale: s2 },
    ],
  };
}

export function createStellaSampleSheet(): Sheet {
  const now = Date.now();
  return {
    id: 'sample-stella-by-starlight',
    title: 'Stella By Starlight',
    key: 'Bb',
    createdAt: now,
    updatedAt: now,
    measures: [
      // A (1-8)
      m1('Em7b5', 'E Locrian'),
      m1('A7b9', 'A HMP5 (Phrygian Dominant)'),
      m1('Cm7', 'C Dorian'),
      m1('F7', 'F Mixolydian'),

      m1('Fm7', 'F Dorian'),
      m1('Bb7', 'Bb Mixolydian'),
      m1('Ebmaj7', 'Eb Lydian'),
      m1('Ab7', 'Ab Lydian Dominant (Lydian b7)'),

      // B (9-16)
      m1('Bbmaj7', 'Bb Ionian (Major)'),
      m2('Em7b5', 'E Locrian', 'A7b9', 'A HMP5 (Phrygian Dominant)'),
      m1('Dm7', 'D Phrygian'),
      m2('Bbm7', 'Bb Dorian', 'Eb7', 'Eb Lydian Dominant (Lydian b7)'),

      m1('Fmaj7', 'F Ionian (Major)'),
      m2('Em7b5', 'E Locrian', 'A7b9', 'A HMP5 (Phrygian Dominant)'),
      m1('Am7b5', 'A Locrian'),
      m1('D7b9', 'D HMP5 (Phrygian Dominant)'),

      // C (17-24)
      m1('G7b9', 'G HMP5 (Phrygian Dominant)'),
      m1('G7b9', 'G HMP5 (Phrygian Dominant)'),
      m1('Cm7', 'C Dorian'),
      m1('Cm7', 'C Dorian'),

      m1('Ab7', 'Ab Lydian Dominant (Lydian b7)'),
      m1('Ab7', 'Ab Lydian Dominant (Lydian b7)'),
      m1('Bbmaj7', 'Bb Ionian (Major)'),
      m1('Bbmaj7', 'Bb Ionian (Major)'),

      // D (25-32)
      m1('Em7b5', 'E Locrian'),
      m1('A7b9', 'A HMP5 (Phrygian Dominant)'),
      m1('Dm7b5', 'D Locrian'),
      m1('G7b9', 'G HMP5 (Phrygian Dominant)'),

      m1('Cm7b5', 'C Locrian'),
      m1('F7b9', 'F HMP5 (Phrygian Dominant)'),
      m1('Bbmaj7', 'Bb Ionian (Major)'),
      m1('Bbmaj7', 'Bb Ionian (Major)'),
    ],
  };
}
