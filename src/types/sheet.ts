import { SheetKeyName } from '../theory/notes';

export interface ChordSlot {
  id: string;
  chord: string;
  scale: string;
}

export interface MeasureEnding {
  number: '1' | '2';
  /** True on the first measure of this volta bracket */
  start?: boolean;
  /** True on the last measure of this volta bracket */
  stop?: boolean;
}

export interface Measure {
  id: string;
  /** 1 to 4 chords per measure */
  slots: ChordSlot[];
  /** Start a new visual row (e.g. from MusicXML <print new-system="yes"/>) */
  newRow?: boolean;
  /** Leading blank columns (0..3) in view mode to align voltas like 2nd ending under 1st ending */
  indentColumns?: number;
  /** Section rehearsal mark like 'A', 'B', 'C' */
  rehearsal?: string;
  /** Left double barline || */
  doubleBarStart?: boolean;
  /** Right double barline || */
  doubleBarEnd?: boolean;
  /** Left repeat barline |: */
  repeatStart?: boolean;
  /** Right repeat barline :| */
  repeatEnd?: boolean;
  /** Optional 1st / 2nd ending volta bracket */
  ending?: MeasureEnding;
}

export interface Sheet {
  id: string;
  title: string;
  key: SheetKeyName;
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
