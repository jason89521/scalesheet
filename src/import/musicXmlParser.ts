import { parseChord } from '../theory/chordParser';
import { SheetKeyName } from '../theory/notes';
import { createId, Measure, MeasureEnding } from '../types/sheet';

export interface ParsedMusicXmlSheet {
  title: string;
  key: SheetKeyName;
  measures: Measure[];
  hasRepeats: boolean;
  hasEndings: boolean;
  chordCount: number;
}

export class MusicXmlImportError extends Error {
  readonly details: string[];

  constructor(message: string, details: string[] = []) {
    super(message);
    this.name = 'MusicXmlImportError';
    this.details = details;
  }
}

const FIFTHS_TO_MAJOR_KEY: Record<number, SheetKeyName> = {
  [-7]: 'B', // Cb -> B
  [-6]: 'Gb',
  [-5]: 'Db',
  [-4]: 'Ab',
  [-3]: 'Eb',
  [-2]: 'Bb',
  [-1]: 'F',
  0: 'C',
  1: 'G',
  2: 'D',
  3: 'A',
  4: 'E',
  5: 'B',
  6: 'Gb', // F# -> Gb
  7: 'Db', // C# -> Db
};

const FIFTHS_TO_MINOR_KEY: Record<number, SheetKeyName> = {
  [-7]: 'G#m', // Abm -> G#m
  [-6]: 'Ebm',
  [-5]: 'Bbm',
  [-4]: 'Fm',
  [-3]: 'Cm',
  [-2]: 'Gm',
  [-1]: 'Dm',
  0: 'Am',
  1: 'Em',
  2: 'Bm',
  3: 'F#m',
  4: 'C#m',
  5: 'G#m',
  6: 'Ebm', // D#m -> Ebm
  7: 'Bbm', // A#m -> Bbm
};

const KIND_TO_SUFFIX: Record<string, string> = {
  major: '',
  minor: 'm',
  augmented: 'aug',
  diminished: 'dim',
  dominant: '7',
  'major-seventh': 'maj7',
  'minor-seventh': 'm7',
  'diminished-seventh': 'dim7',
  'augmented-seventh': '7#5',
  'half-diminished': 'm7b5',
  'major-minor': 'm(maj7)',
  'major-sixth': '6',
  'minor-sixth': 'm6',
  'dominant-ninth': '9',
  'major-ninth': 'maj9',
  'minor-ninth': 'm9',
  'dominant-11th': '11',
  'major-11th': 'maj11',
  'minor-11th': 'm11',
  'dominant-13th': '13',
  'major-13th': 'maj13',
  'minor-13th': 'm13',
  'suspended-second': 'sus2',
  'suspended-fourth': 'sus4',
};

const UNSUPPORTED_WORDS_PATTERN =
  /\b(D\.?\s*C\.?|D\.?\s*S\.?|Da\s+Capo|Dal\s+Segno|To\s+Coda|Coda|Fine|al\s+Coda|al\s+Fine)\b/i;

function getChildText(parent: Element | Document, tagName: string): string {
  const el = parent.querySelector(tagName);
  return el?.textContent?.trim() ?? '';
}

function alterToAccidental(alterStr: string): string {
  const alter = Number(alterStr);
  if (Number.isNaN(alter) || alter === 0) return '';
  if (alter === -1) return 'b';
  if (alter === -2) return 'bb';
  if (alter === 1) return '#';
  if (alter === 2) return '##';
  return '';
}

function mapKeySignature(fifthsStr: string, modeStr: string): SheetKeyName {
  const fifths = Number(fifthsStr);
  const clamped = Number.isNaN(fifths) ? 0 : Math.max(-7, Math.min(7, Math.trunc(fifths)));
  const isMinor = modeStr.toLowerCase() === 'minor';
  return isMinor
    ? (FIFTHS_TO_MINOR_KEY[clamped] ?? 'Am')
    : (FIFTHS_TO_MAJOR_KEY[clamped] ?? 'C');
}

function convertHarmonyToChordSymbol(harmony: Element): string | null {
  const rootStep = getChildText(harmony, 'root > root-step');
  if (!rootStep) return null;

  const rootAlter = alterToAccidental(getChildText(harmony, 'root > root-alter'));
  const root = `${rootStep.toUpperCase()}${rootAlter}`;

  const kindEl = harmony.querySelector('kind');
  const kindValue = kindEl?.textContent?.trim() ?? '';
  const kindText = kindEl?.getAttribute('text')?.trim() ?? '';

  if (kindValue === 'none' || /^N\.?C\.?$/i.test(kindText)) {
    return '';
  }

  let suffix: string;
  if (kindValue in KIND_TO_SUFFIX) {
    suffix = KIND_TO_SUFFIX[kindValue];
  } else if (kindText) {
    // Normalize common iReal shorthand if <kind> is 'other' or custom
    suffix = kindText
      .replace(/^(\^|Δ)/, 'maj')
      .replace(/^-/, 'm')
      .replace(/^h7?$/i, 'm7b5')
      .replace(/^o7$/, 'dim7')
      .replace(/^o$/, 'dim');
  } else {
    suffix = kindValue;
  }

  // Handle explicit 'alt' from iReal Pro text attribute (e.g. dominant + text="7alt")
  const hasExplicitAlt = /alt/i.test(kindText);

  const degrees = Array.from(harmony.querySelectorAll('degree')).map((deg) => ({
    value: getChildText(deg, 'degree-value'),
    alter: Number(getChildText(deg, 'degree-alter') || '0'),
    type: getChildText(deg, 'degree-type').toLowerCase(),
  }));

  if (hasExplicitAlt && (kindValue === 'dominant' || suffix === '7')) {
    suffix = '7alt';
  } else if (degrees.length > 0) {
    const adds4 = degrees.some((d) => d.value === '4' && d.alter === 0 && d.type === 'add');
    const subs3 = degrees.some((d) => d.value === '3' && d.type === 'subtract');
    const adds2 = degrees.some((d) => d.value === '2' && d.alter === 0 && d.type === 'add');
    const adds9Natural = degrees.some((d) => d.value === '9' && d.alter === 0 && d.type === 'add');

    // Detect 6/9 or m6/9
    if ((kindValue === 'major-sixth' || kindValue === 'minor-sixth') && adds9Natural) {
      suffix = `${suffix}/9`;
    }

    // Detect 7sus4 / 9sus4 / sus4 / sus2 encoded via add 4 + subtract 3
    if (adds4 && subs3 && !suffix.includes('sus')) {
      suffix = `${suffix}sus4`;
    } else if (adds2 && subs3 && !suffix.includes('sus')) {
      suffix = `${suffix}sus2`;
    }

    // Append remaining alterations / tensions (e.g. b5, #5, b9, #9, #11, b13, add9)
    for (const deg of degrees) {
      if (!deg.value) continue;
      if (deg.type === 'subtract') continue;
      if (subs3 && (deg.value === '4' || deg.value === '2') && deg.alter === 0) continue;
      if ((kindValue === 'major-sixth' || kindValue === 'minor-sixth') && deg.value === '9' && deg.alter === 0) {
        continue;
      }

      const acc = alterToAccidental(String(deg.alter));
      if (deg.type === 'alter' || deg.alter !== 0) {
        const token = `${acc}${deg.value}`;
        if (!suffix.includes(token)) {
          suffix = `${suffix}${token}`;
        }
      } else if (deg.type === 'add') {
        const token = deg.value;
        if (suffix === '' || suffix === 'm') {
          suffix = `${suffix}add${token}`;
        } else if (!suffix.includes(token)) {
          suffix = `${suffix}${token}`;
        }
      }
    }
  }

  // Optional slash bass
  const bassStep = getChildText(harmony, 'bass > bass-step');
  let bassPart = '';
  if (bassStep) {
    const bassAlter = alterToAccidental(getChildText(harmony, 'bass > bass-alter'));
    bassPart = `/${bassStep.toUpperCase()}${bassAlter}`;
  }

  return `${root}${suffix}${bassPart}`;
}

function checkUnsupportedDirections(measureEl: Element, measureNum: number): string[] {
  const issues: string[] = [];

  if (measureEl.querySelector('direction direction-type segno')) {
    issues.push(`第 ${measureNum} 小節包含不支援的 Segno（𝄋）跳轉記號`);
  }
  if (measureEl.querySelector('direction direction-type coda')) {
    issues.push(`第 ${measureNum} 小節包含不支援的 Coda（𝄌）跳轉記號`);
  }

  const wordsEls = Array.from(measureEl.querySelectorAll('direction direction-type words'));
  for (const w of wordsEls) {
    const text = w.textContent?.trim() ?? '';
    if (text && UNSUPPORTED_WORDS_PATTERN.test(text)) {
      issues.push(`第 ${measureNum} 小節包含不支援的跳轉文字「${text}」`);
    }
  }

  const soundEls = Array.from(measureEl.querySelectorAll('sound'));
  const unsupportedSoundAttrs = ['dacapo', 'dalsegno', 'segno', 'coda', 'tocoda', 'fine'];
  for (const s of soundEls) {
    for (const attr of unsupportedSoundAttrs) {
      if (s.hasAttribute(attr)) {
        issues.push(`第 ${measureNum} 小節包含不支援的演奏跳轉屬性（${attr}）`);
        break;
      }
    }
  }

  return issues;
}

/**
 * Parses an uncompressed MusicXML (.musicxml / .xml) string into ScaleSheet data.
 * Strictly rejects unsupported navigation markers, measures with >4 chords, or unparseable chords.
 */
export function parseMusicXml(xmlText: string, fallbackTitle = '未命名匯入譜'): ParsedMusicXmlSheet {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');

  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    throw new MusicXmlImportError('無法解析 XML 檔案，請確認這是有效的 .musicxml 或 .xml 檔案。');
  }

  const scoreRoot = doc.documentElement;
  if (!scoreRoot || scoreRoot.tagName !== 'score-partwise') {
    throw new MusicXmlImportError(
      '不支援的 MusicXML 格式（僅支援 score-partwise 格式，如 iReal Pro 匯出的 .musicxml）。'
    );
  }

  const partEl = scoreRoot.querySelector('part');
  if (!partEl) {
    throw new MusicXmlImportError('檔案中找不到樂譜聲部（<part>）資料。');
  }

  const measureEls = Array.from(partEl.querySelectorAll(':scope > measure'));
  if (measureEls.length === 0) {
    throw new MusicXmlImportError('檔案中找不到任何小節（<measure>）資料。');
  }

  const rawTitle =
    getChildText(scoreRoot, 'work > work-title') ||
    getChildText(scoreRoot, 'movement-title') ||
    fallbackTitle;
  const title = rawTitle.trim() || '未命名匯入譜';

  // Detect key from the first <key> element
  const firstKeyEl = partEl.querySelector('attributes > key');
  const key: SheetKeyName = firstKeyEl
    ? mapKeySignature(getChildText(firstKeyEl, 'fifths'), getChildText(firstKeyEl, 'mode'))
    : 'C';

  const errors: string[] = [];
  const measures: Measure[] = [];
  let activeEnding: '1' | '2' | null = null;
  let inMeasureRepeat = false;
  let hasRepeats = false;
  let hasEndings = false;
  let chordCount = 0;

  for (let i = 0; i < measureEls.length; i++) {
    const measureEl = measureEls[i];
    const measureNum = i + 1;

    // 1. Check unsupported navigation markers (D.S., D.C., Coda, Segno, Fine)
    errors.push(...checkUnsupportedDirections(measureEl, measureNum));

    // 2. Track measure-repeat (%) state
    const measureRepeatEl = measureEl.querySelector('attributes > measure-style > measure-repeat');
    if (measureRepeatEl) {
      const mrType = measureRepeatEl.getAttribute('type');
      if (mrType === 'start') {
        inMeasureRepeat = true;
      } else if (mrType === 'stop') {
        inMeasureRepeat = false;
      }
    }

    // 3. Parse rehearsal mark and barlines (repeat, double bar, 1st/2nd endings).
    // Note: iReal Pro emits <print new-system="yes"/> mechanically every 4 measures
    // regardless of 2nd endings or rehearsal sections, so row breaks are derived from
    // musical structure in applyLayoutRowAlignment() instead.
    const rehearsalText = getChildText(measureEl, 'direction > direction-type > rehearsal');

    let repeatStart = false;
    let repeatEnd = false;
    let doubleBarStart = false;
    let doubleBarEnd = false;
    let ending: MeasureEnding | undefined;

    const barlines = Array.from(measureEl.querySelectorAll(':scope > barline'));
    let endingStartedHere: '1' | '2' | null = null;
    let endingStoppedHere = false;
    let endingDiscontinuedHere = false;

    for (const barline of barlines) {
      const location = (barline.getAttribute('location') ?? '').trim().toLowerCase();
      const barStyle = getChildText(barline, 'bar-style').toLowerCase();
      const repeatEl = barline.querySelector('repeat');
      if (repeatEl) {
        const direction = repeatEl.getAttribute('direction');
        if (direction === 'forward') {
          repeatStart = true;
          hasRepeats = true;
        } else if (direction === 'backward') {
          repeatEnd = true;
          hasRepeats = true;
        }
      } else if (barStyle === 'light-light') {
        if (location === 'left') {
          doubleBarStart = true;
        } else {
          doubleBarEnd = true;
        }
      }

      const endingEl = barline.querySelector('ending');
      if (endingEl) {
        const numRaw = (endingEl.getAttribute('number') ?? '').trim();
        const type = (endingEl.getAttribute('type') ?? '').trim();

        if (numRaw !== '1' && numRaw !== '2') {
          errors.push(
            `第 ${measureNum} 小節出現不支援的房號「${numRaw || '未知'}」（目前僅支援一房 1. 與二房 2.）`
          );
          continue;
        }

        if (type === 'start') {
          endingStartedHere = numRaw;
          activeEnding = numRaw;
          hasEndings = true;
        } else if (type === 'stop') {
          endingStoppedHere = true;
        } else if (type === 'discontinue') {
          endingDiscontinuedHere = true;
        }
      }
    }

    if (endingStartedHere || activeEnding) {
      ending = {
        number: endingStartedHere ?? activeEnding!,
        ...(endingStartedHere ? { start: true } : {}),
        ...(endingStoppedHere ? { stop: true } : {}),
      };
    }

    if (endingStoppedHere || endingDiscontinuedHere) {
      activeEnding = null;
    }

    // 4. Parse harmonies in this measure (ignore hidden print-object="no" harmonies)
    const harmonyEls = Array.from(measureEl.querySelectorAll(':scope > harmony')).filter(
      (h) => h.getAttribute('print-object') !== 'no'
    );
    if (harmonyEls.length > 4) {
      errors.push(
        `第 ${measureNum} 小節包含 ${harmonyEls.length} 個和弦，超過每小節最多 4 個和弦的上限`
      );
      continue;
    }

    let chordSymbols: string[] = [];
    if (harmonyEls.length > 0) {
      for (const h of harmonyEls) {
        const symbol = convertHarmonyToChordSymbol(h);
        if (symbol === null) continue;
        if (symbol !== '') {
          const parsed = parseChord(symbol);
          if (!parsed) {
            errors.push(`第 ${measureNum} 小節的和弦「${symbol}」無法解析`);
          } else {
            chordCount += 1;
          }
        }
        chordSymbols.push(symbol);
      }
    } else if (inMeasureRepeat && measures.length > 0) {
      // '%' repeat previous measure
      const prevMeasure = measures[measures.length - 1];
      chordSymbols = prevMeasure.slots.map((s) => s.chord);
      chordCount += chordSymbols.filter((c) => c.trim() !== '').length;
    }

    const slots =
      chordSymbols.length > 0
        ? chordSymbols.map((chord) => ({ id: createId(), chord, scale: '' }))
        : [{ id: createId(), chord: '', scale: '' }];

    measures.push({
      id: createId(),
      slots,
      ...(rehearsalText ? { rehearsal: rehearsalText } : {}),
      ...(doubleBarStart ? { doubleBarStart: true } : {}),
      ...(doubleBarEnd ? { doubleBarEnd: true } : {}),
      ...(repeatStart ? { repeatStart: true } : {}),
      ...(repeatEnd ? { repeatEnd: true } : {}),
      ...(ending ? { ending } : {}),
    });
  }

  if (errors.length > 0) {
    throw new MusicXmlImportError(
      `此 MusicXML 檔案包含不支援的記號或無法解析的和弦（共 ${errors.length} 項問題），無法匯入：`,
      errors
    );
  }

  applyLayoutRowAlignment(measures);

  return {
    title,
    key,
    measures,
    hasRepeats,
    hasEndings,
    chordCount,
  };
}

/**
 * Ensures section breaks and 2nd-ending volta rows align visually with iReal Pro:
 * - New sections (rehearsal marks) and 2nd endings after a repeat bar start a fresh row.
 * - A 2nd-ending row with fewer than 4 measures is indented to sit directly beneath the 1st ending.
 */
function applyLayoutRowAlignment(measures: Measure[]): void {
  for (let i = 1; i < measures.length; i++) {
    const prev = measures[i - 1];
    const curr = measures[i];

    // New rehearsal section (e.g. [B], [A]) starts on a new row
    if (curr.rehearsal) {
      curr.newRow = true;
    }

    // 2nd ending after a backward repeat starts on a new row
    if (curr.ending?.number === '2' && curr.ending.start && prev.repeatEnd) {
      curr.newRow = true;
    }

    // Measure immediately following a 2nd-ending section with a double bar starts a new row
    if (prev.ending?.number === '2' && !curr.ending && (prev.doubleBarEnd || curr.doubleBarStart)) {
      curr.newRow = true;
    }
  }

  // Simulate row chunking (max 4 measures per row, breaking on newRow) to indent 2nd ending under 1st ending
  const rows: Measure[][] = [];
  let currentRow: Measure[] = [];
  for (const m of measures) {
    if (currentRow.length > 0 && (m.newRow || currentRow.length >= 4)) {
      rows.push(currentRow);
      currentRow = [];
    }
    currentRow.push(m);
  }
  if (currentRow.length > 0) {
    rows.push(currentRow);
  }

  for (let r = 1; r < rows.length; r++) {
    const prevRow = rows[r - 1];
    const row = rows[r];
    const first = row[0];
    if (first.ending?.number === '2' && first.ending.start && row.length < 4) {
      const prevIndent = prevRow[0]?.indentColumns ?? 0;
      const ending1Idx = prevRow.findIndex((m) => m.ending?.number === '1' && m.ending.start);
      if (ending1Idx >= 0) {
        const targetCol = prevIndent + ending1Idx;
        if (targetCol > 0 && targetCol + row.length <= 4) {
          first.indentColumns = targetCol;
        }
      }
    }
  }
}
