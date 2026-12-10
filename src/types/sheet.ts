import { MajorKeyName } from '../theory/notes';

export interface ChordSlot {
  id: string;
  chord: string;
  scale: string;
}

export interface Measure {
  id: string;
  /** 1 chord = 4 beats, 2 chords = 2 beats each */
  slots: [ChordSlot] | [ChordSlot, ChordSlot];
}

export interface Sheet {
  id: string;
  title: string;
  key: MajorKeyName;
  measures: Measure[];
  createdAt: number;
  updatedAt: number;
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createEmptyMeasure(): Measure {
  return {
    id: createId(),
    slots: [{ id: createId(), chord: '', scale: '' }],
  };
}
