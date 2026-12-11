import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Minus, Plus, Sparkles, Trash2 } from 'lucide-react';
import { ChordSymbol } from '@/components/ChordSymbol';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { parseChord } from '@/theory/chordParser';
import { formatScaleForSheet } from '@/theory/scales';
import { ChordSlot, Measure } from '@/types/sheet';

interface MeasureRowProps {
  measures: Measure[];
  startMeasureNumber: number;
  indentColumns?: number;
  isLastRow: boolean;
  hideScales: boolean;
  isEditMode: boolean;
  onSelectSlot: (measureId: string, slot: ChordSlot, measureNumber: number) => void;
  onUpdateSlot: (
    measureId: string,
    slotId: string,
    patch: Partial<Pick<ChordSlot, 'chord' | 'scale'>>
  ) => void;
  onSetSlotCount: (measureId: string, count: number) => void;
  onDeleteMeasure: (measureId: string) => void;
}

/**
 * Minimum horizontal compression ratio before switching to proportional font shrinking.
 * Matches iReal Pro's condensed feel in dense 4-chord measures while keeping glyphs crisp.
 */
const MIN_CONDENSE_RATIO = 0.58;

/**
 * Minimum horizontal compression ratio for staggered scale badges in dense 3–4 chord measures
 * before falling back to ellipsis truncation.
 */
const MIN_SCALE_CONDENSE_RATIO = 0.78;
const SCALE_TRACK_GAP = 6;
const SCALE_EDGE_MARGIN = 2;
const STAGGERED_SLOT_PAD_X = 2;
/** Horizontal padding (px-1 = 4px * 2) + 1px subpixel safety for staggered scale badges */
const SCALE_BADGE_PAD_X = 9;

interface ScalePillFit {
  scaleX: number;
  maxBadgeWidth: number | null;
}

interface MeasureFitState {
  scaleX: number;
  scaleY: number;
  useEqualGrid: boolean;
  naturalWidths: number[];
  naturalHeights: number[];
  scalePills: ScalePillFit[];
}

function roundScale(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function areArraysEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function areScalePillsEqual(a: ScalePillFit[], b: ScalePillFit[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i].scaleX !== b[i].scaleX || a[i].maxBadgeWidth !== b[i].maxBadgeWidth) {
      return false;
    }
  }
  return true;
}

function fitPillToBudget(naturalWidth: number, budget: number): ScalePillFit {
  if (naturalWidth <= 0 || budget <= 0 || naturalWidth <= budget) {
    return { scaleX: 1, maxBadgeWidth: null };
  }
  if (naturalWidth * MIN_SCALE_CONDENSE_RATIO <= budget) {
    return {
      scaleX: roundScale(budget / naturalWidth),
      maxBadgeWidth: null,
    };
  }
  return {
    scaleX: MIN_SCALE_CONDENSE_RATIO,
    maxBadgeWidth: Math.max(16, Math.floor(budget / MIN_SCALE_CONDENSE_RATIO)),
  };
}

function allocatePairBudgets(needA: number, needB: number, totalSpan: number): [number, number] {
  if (needA <= 0 && needB <= 0) return [0, 0];
  if (needA <= 0) return [0, Math.max(16, totalSpan)];
  if (needB <= 0) return [Math.max(16, totalSpan), 0];

  const usable = Math.max(32, totalSpan - SCALE_TRACK_GAP);
  if (needA + needB <= usable) {
    return [needA, needB];
  }
  const half = usable / 2;
  if (needA < half) return [needA, usable - needA];
  if (needB < half) return [usable - needB, needB];
  return [half, half];
}

interface ViewMeasureCellProps {
  measure: Measure;
  measureNum: number;
  isLastInRow: boolean;
  isFinalMeasure: boolean;
  rowHasTopMarks: boolean;
  hideScales: boolean;
  onSelectSlot: (measureId: string, slot: ChordSlot, measureNumber: number) => void;
}

const ViewMeasureCell: React.FC<ViewMeasureCellProps> = ({
  measure,
  measureNum,
  isLastInRow,
  isFinalMeasure,
  rowHasTopMarks,
  hideScales,
  onSelectSlot,
}) => {
  const slotCount = measure.slots.length;
  const isStaggered = slotCount >= 3;
  const hasRepeatStart = Boolean(measure.repeatStart);
  const hasRepeatEnd = Boolean(measure.repeatEnd);
  const hasDoubleBarStart = !hasRepeatStart && Boolean(measure.doubleBarStart);
  const hasDoubleBarEnd =
    !hasRepeatEnd && !isFinalMeasure && Boolean(measure.doubleBarEnd);
  const ending = measure.ending;
  const rehearsal = measure.rehearsal;

  const slotsContainerRef = useRef<HTMLDivElement>(null);
  const slotButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const chordMeasureRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const scaleTextMeasureRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const [fit, setFit] = useState<MeasureFitState>({
    scaleX: 1,
    scaleY: 1,
    useEqualGrid: slotCount <= 2,
    naturalWidths: [],
    naturalHeights: [],
    scalePills: [],
  });

  const slotsSignature = measure.slots.map((s) => s.chord.trim()).join('|');
  const scalesSignature = hideScales
    ? ''
    : measure.slots.map((s) => s.scale.trim()).join('|');
  const measureHasScale = !hideScales && measure.slots.some((s) => s.scale.trim().length > 0);

  const recomputeFit = useCallback(() => {
    const container = slotsContainerRef.current;
    if (!container) return;

    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    if (containerWidth <= 0) return;

    const naturalWidths: number[] = [];
    const naturalHeights: number[] = [];
    for (let i = 0; i < slotCount; i += 1) {
      const el = chordMeasureRefs.current[i];
      naturalWidths.push(el ? el.offsetWidth : 0);
      naturalHeights.push(el ? el.offsetHeight : 0);
    }

    // Horizontal padding + gap overhead matching the slot container classes below
    const slotPadX = slotCount === 1 ? 10 : slotCount === 2 ? 6 : 4;
    const gapX = slotCount === 1 ? 0 : slotCount === 2 ? 4 : 2;
    const containerPadX = slotCount >= 3 ? 2 : 0;
    const safetyMargin = 3;
    const overheadX =
      containerPadX + slotCount * slotPadX + Math.max(0, slotCount - 1) * gapX + safetyMargin;

    const availableTextWidth = Math.max(20, containerWidth - overheadX);
    const totalNaturalWidth = naturalWidths.reduce((sum, w) => sum + w, 0);

    let useEqualGrid = slotCount <= 2;
    if (slotCount === 2) {
      const halfAvail = availableTextWidth / 2;
      if (Math.max(naturalWidths[0], naturalWidths[1]) > halfAvail) {
        useEqualGrid = false;
      }
    }

    let rawScaleX = 1;
    if (totalNaturalWidth > availableTextWidth && totalNaturalWidth > 0) {
      rawScaleX = availableTextWidth / totalNaturalWidth;
    }

    let scaleX = 1;
    let scaleY = 1;
    if (rawScaleX < 1) {
      if (rawScaleX >= MIN_CONDENSE_RATIO) {
        scaleX = rawScaleX;
        scaleY = 1;
      } else {
        scaleX = rawScaleX;
        scaleY = rawScaleX / MIN_CONDENSE_RATIO;
      }
    }

    // Prevent vertical overflow (keep the same vertical reserve as 1–2 chord measures so chords don't shrink)
    const maxNaturalHeight = Math.max(0, ...naturalHeights);
    const verticalReserve = measureHasScale ? 28 : 10;
    const availableChordHeight = containerHeight - verticalReserve;
    if (
      availableChordHeight > 14 &&
      maxNaturalHeight > 0 &&
      maxNaturalHeight * scaleY > availableChordHeight
    ) {
      const heightFit = availableChordHeight / maxNaturalHeight;
      scaleY = Math.min(scaleY, heightFit);
      scaleX = Math.min(scaleX, scaleY);
    }

    const nextScaleX = roundScale(Math.max(0.25, Math.min(1, scaleX)));
    const nextScaleY = roundScale(Math.max(0.25, Math.min(1, scaleY)));

    // Compute per-slot scale pill budgets & gentle horizontal compression for staggered 3–4 chord measures
    const scalePills: ScalePillFit[] = [];
    if (isStaggered && !hideScales) {
      const slotRects: Array<{ left: number; right: number }> = [];
      const naturalPillWidths: number[] = [];
      for (let i = 0; i < slotCount; i += 1) {
        const btn = slotButtonRefs.current[i];
        const left = btn ? btn.offsetLeft : Math.round((containerWidth * i) / slotCount);
        const width = btn ? btn.offsetWidth : Math.round(containerWidth / slotCount);
        slotRects.push({ left, right: left + width });

        const textEl = scaleTextMeasureRefs.current[i];
        naturalPillWidths.push(textEl ? textEl.scrollWidth + SCALE_BADGE_PAD_X : 0);
      }

      const innerLeft = (i: number) => slotRects[i].left + STAGGERED_SLOT_PAD_X;
      const innerRight = (i: number) => slotRects[i].right - STAGGERED_SLOT_PAD_X;
      const budgets = new Array<number>(slotCount).fill(0);

      if (slotCount === 4) {
        // Bottom track: slot 0 (left-aligned) and slot 2 (left-aligned, extending over slot 3's bottom)
        budgets[2] = Math.max(16, containerWidth - innerLeft(2) - SCALE_EDGE_MARGIN);
        budgets[0] =
          naturalPillWidths[2] > 0
            ? Math.max(16, innerLeft(2) - innerLeft(0) - SCALE_TRACK_GAP)
            : Math.max(16, containerWidth - innerLeft(0) - SCALE_EDGE_MARGIN);

        // Top track: slot 1 (left-aligned) and slot 3 (right-aligned) share [innerLeft(1), innerRight(3)]
        const topSpan = Math.max(16, innerRight(3) - innerLeft(1));
        const [budget1, budget3] = allocatePairBudgets(
          naturalPillWidths[1],
          naturalPillWidths[3],
          topSpan
        );
        budgets[1] = budget1;
        budgets[3] = budget3;
      } else if (slotCount === 3) {
        // Bottom track: slot 0 (left-aligned) and slot 2 (right-aligned) share [innerLeft(0), innerRight(2)]
        const bottomSpan = Math.max(16, innerRight(2) - innerLeft(0));
        const [budget0, budget2] = allocatePairBudgets(
          naturalPillWidths[0],
          naturalPillWidths[2],
          bottomSpan
        );
        budgets[0] = budget0;
        budgets[2] = budget2;

        // Top track: slot 1 (left-aligned) owns the entire top space to the right
        budgets[1] = Math.max(16, containerWidth - innerLeft(1) - SCALE_EDGE_MARGIN);
      }

      for (let i = 0; i < slotCount; i += 1) {
        scalePills.push(fitPillToBudget(naturalPillWidths[i], budgets[i]));
      }
    }

    setFit((prev) => {
      if (
        prev.scaleX === nextScaleX &&
        prev.scaleY === nextScaleY &&
        prev.useEqualGrid === useEqualGrid &&
        areArraysEqual(prev.naturalWidths, naturalWidths) &&
        areArraysEqual(prev.naturalHeights, naturalHeights) &&
        areScalePillsEqual(prev.scalePills, scalePills)
      ) {
        return prev;
      }
      return {
        scaleX: nextScaleX,
        scaleY: nextScaleY,
        useEqualGrid,
        naturalWidths,
        naturalHeights,
        scalePills,
      };
    });
  }, [slotCount, isStaggered, hideScales, measureHasScale]);

  useLayoutEffect(() => {
    recomputeFit();
  }, [
    recomputeFit,
    slotsSignature,
    scalesSignature,
    fit.scaleX,
    fit.scaleY,
    hasRepeatStart,
    hasRepeatEnd,
    hasDoubleBarStart,
    hasDoubleBarEnd,
    isFinalMeasure,
  ]);

  useEffect(() => {
    const container = slotsContainerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      recomputeFit();
    });
    observer.observe(container);

    let active = true;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (active) recomputeFit();
      });
    }

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [recomputeFit]);

  const isScaled = fit.scaleX < 1 || fit.scaleY < 1;

  return (
    <div className="flex min-h-0 min-w-0 flex-col">
      {/* Dedicated top annotation strip above barlines (iReal Pro style) */}
      {rowHasTopMarks && (
        <div className="relative mb-1 h-4 shrink-0">
          {rehearsal && (
            <span
              aria-label={`段落 ${rehearsal}`}
              className="pointer-events-none absolute bottom-0 left-0 z-20 inline-flex h-4 min-w-4 items-center justify-center rounded-[3px] bg-[#1F1D1A] px-1 font-sans text-[10px] leading-none font-extrabold text-[#FDFBF7] select-none"
            >
              {rehearsal}
            </span>
          )}
          {ending && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute right-2 bottom-0 left-0 z-10 h-3.5 border-t-[1.5px] border-[#1F1D1A] ${
                ending.start ? 'border-l-[1.5px]' : ''
              } ${ending.stop && !ending.start ? 'border-r-[1.5px]' : ''}`}
            >
              {ending.start && (
                <span className="absolute top-0.5 left-1 font-sans text-[10px] leading-none font-extrabold text-[#1F1D1A] select-none">
                  {ending.number}.
                </span>
              )}
            </div>
          )}
        </div>
      )}

      <div
        data-slots={slotCount}
        className={`measure-cell relative flex min-h-0 flex-1 min-w-0 items-stretch border-l-2 border-[#3D3730]/80 ${
          hasRepeatStart
            ? 'measure-repeat-start pl-3'
            : hasDoubleBarStart
              ? 'measure-double-bar-start pl-2'
              : ''
        } ${
          hasRepeatEnd
            ? 'measure-repeat-end pr-3'
            : isFinalMeasure
              ? 'measure-final-barline pr-2'
              : hasDoubleBarEnd
                ? 'measure-double-bar-end pr-2'
                : isLastInRow
                  ? 'border-r-2 border-r-[#3D3730]/80'
                  : ''
        }`}
      >
        {/* Left Repeat Sign inner thin line + dots |: */}
        {hasRepeatStart && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-[3px] z-10 flex items-center gap-[3px]"
          >
            <div className="h-full w-[1.5px] bg-[#1F1D1A]" />
            <div className="flex flex-col gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1F1D1A]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#1F1D1A]" />
            </div>
          </div>
        )}

        {/* Right Repeat Sign inner thin line + dots :| */}
        {hasRepeatEnd && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-[3px] bottom-0 z-10 flex items-center gap-[3px]"
          >
            <div className="flex flex-col gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1F1D1A]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#1F1D1A]" />
            </div>
            <div className="h-full w-[1.5px] bg-[#1F1D1A]" />
          </div>
        )}

        {/* Chord slots: equal grid when 1-2 chords fit their halves; proportional flex otherwise */}
        <div
          ref={slotsContainerRef}
          className={
            fit.useEqualGrid
              ? `relative grid h-full min-h-0 w-full items-stretch ${
                  slotCount === 2 ? 'grid-cols-2 gap-1' : 'grid-cols-1'
                }`
              : `relative flex h-full min-h-0 w-full items-stretch ${
                  slotCount === 2 ? 'gap-1' : 'gap-0.5 px-[1px]'
                }`
          }
        >
          {measure.slots.map((slot, slotIdx) => {
            const trimmedChord = slot.chord.trim();
            const trimmedScale = slot.scale.trim();
            const displayScale = formatScaleForSheet(trimmedScale, slotCount);
            const naturalWidth = fit.naturalWidths[slotIdx] ?? 0;
            const naturalHeight = fit.naturalHeights[slotIdx] ?? 0;
            const isTopScale = isStaggered && slotIdx % 2 === 1;
            const alignRight = isStaggered && slotIdx === slotCount - 1;
            const pillFit = fit.scalePills[slotIdx] ?? { scaleX: 1, maxBadgeWidth: null };

            const chordNode = (
              <span
                className="inline-block shrink-0 align-top"
                style={
                  isScaled && naturalWidth > 0
                    ? {
                        width: `${Math.ceil(naturalWidth * fit.scaleX)}px`,
                        height:
                          fit.scaleY < 1 && naturalHeight > 0
                            ? `${Math.ceil(naturalHeight * fit.scaleY)}px`
                            : undefined,
                      }
                    : undefined
                }
              >
                <span
                  ref={(el) => {
                    chordMeasureRefs.current[slotIdx] = el;
                  }}
                  className={`chord-symbol-text inline-block w-max font-sans ${
                    trimmedChord ? 'text-[#1F1D1A]' : 'text-[#C4BAAB]'
                  }`}
                  style={
                    isScaled
                      ? {
                          transform: `scale(${fit.scaleX}, ${fit.scaleY})`,
                          transformOrigin: 'left top',
                        }
                      : undefined
                  }
                >
                  <ChordSymbol chord={trimmedChord} />
                </span>
              </span>
            );

            return (
              <button
                key={slot.id}
                ref={(el) => {
                  slotButtonRefs.current[slotIdx] = el;
                }}
                type="button"
                onClick={() => onSelectSlot(measure.id, slot, measureNum)}
                aria-label={
                  trimmedChord
                    ? `第 ${measureNum} 小節 ${trimmedChord}${!hideScales && trimmedScale ? `，${trimmedScale}` : ''}`
                    : `第 ${measureNum} 小節空白`
                }
                className={`group flex h-full min-h-0 flex-col items-start justify-center rounded-lg text-left transition hover:bg-[#F2ECE0]/85 active:scale-[0.98] ${
                  isStaggered ? 'py-0' : 'py-1'
                } ${
                  fit.useEqualGrid
                    ? slotCount === 2
                      ? 'min-w-0 w-full px-[3px]'
                      : 'min-w-0 w-full pl-1.5 pr-1'
                    : slotCount === 2
                      ? 'flex-[1_0_auto] px-[3px]'
                      : 'flex-[1_0_auto] px-0.5'
                }`}
              >
                {isStaggered ? (
                  <div className="relative flex w-full items-center">
                    {chordNode}

                    {!hideScales && (
                      <div
                        className={`absolute z-10 flex items-center ${
                          isTopScale ? 'bottom-full mb-[1px]' : 'top-full mt-[1px]'
                        } ${alignRight ? 'right-0 justify-end' : 'left-0 justify-start'}`}
                      >
                        {displayScale ? (
                          <span
                            title={trimmedScale}
                            className="chord-scale-text inline-flex items-center rounded bg-[#FEF3C7]/90 px-1 py-[1px] leading-[1.15] font-semibold text-[#92400E] ring-1 ring-[#F59E0B]/25"
                            style={{
                              maxWidth:
                                pillFit.maxBadgeWidth !== null
                                  ? `${pillFit.maxBadgeWidth}px`
                                  : undefined,
                              transform:
                                pillFit.scaleX < 1 ? `scaleX(${pillFit.scaleX})` : undefined,
                              transformOrigin: alignRight ? 'right center' : 'left center',
                            }}
                          >
                            <span
                              ref={(el) => {
                                scaleTextMeasureRefs.current[slotIdx] = el;
                              }}
                              className="block truncate"
                            >
                              {displayScale}
                            </span>
                          </span>
                        ) : trimmedChord ? (
                          <span className="chord-scale-text inline-flex items-center gap-0.5 whitespace-nowrap py-0.5 text-[#A39888] opacity-0 transition group-hover:opacity-100">
                            <Plus className="h-2.5 w-2.5 shrink-0" />
                            <span>Scale</span>
                          </span>
                        ) : null}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {chordNode}

                    {!hideScales && (
                      <div className="mt-0.5 flex w-0 min-w-full shrink-0 items-center">
                        {displayScale ? (
                          <span
                            title={trimmedScale}
                            className={`chord-scale-text inline-block max-w-full truncate rounded bg-[#FEF3C7]/90 py-0.5 font-semibold text-[#92400E] ring-1 ring-[#F59E0B]/25 ${
                              slotCount >= 2 ? 'px-1' : 'px-1.5'
                            }`}
                          >
                            {displayScale}
                          </span>
                        ) : trimmedChord ? (
                          <span className="chord-scale-text inline-flex items-center gap-0.5 py-0.5 text-[#A39888] opacity-0 transition group-hover:opacity-100">
                            <Plus className="h-2.5 w-2.5 shrink-0" />
                            <span>Scale</span>
                          </span>
                        ) : null}
                      </div>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const MeasureRow: React.FC<MeasureRowProps> = ({
  measures,
  startMeasureNumber,
  indentColumns = 0,
  isLastRow,
  hideScales,
  isEditMode,
  onSelectSlot,
  onUpdateSlot,
  onSetSlotCount,
  onDeleteMeasure,
}) => {
  if (isEditMode) {
    return (
      <div className="mb-3 rounded-xl border border-[#E7DFD1] bg-[#FDFBF7] px-2 py-2.5 shadow-xs sm:px-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {measures.map((measure, idx) => {
            const measureNum = startMeasureNumber + idx;
            const slotCount = measure.slots.length;
            return (
              <div
                key={measure.id}
                className="flex flex-col rounded-lg border border-[#E2D9C8] bg-[#FBF8F1] p-2"
              >
                <div className="mb-1.5 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-xs font-semibold text-[#8C8275]">
                      #{measureNum}
                    </span>
                    {measure.rehearsal && (
                      <Badge
                        title={`段落 ${measure.rehearsal}`}
                        className="rounded px-1 py-0 font-sans text-[10px] font-extrabold"
                      >
                        {measure.rehearsal}
                      </Badge>
                    )}
                    {measure.repeatStart && (
                      <Badge
                        variant="secondary"
                        title="反覆起點"
                        className="rounded px-1 py-0 font-mono text-[10px] font-bold"
                      >
                        |:
                      </Badge>
                    )}
                    {measure.ending && (
                      <Badge
                        variant="key"
                        title={`第 ${measure.ending.number} 房`}
                        className="rounded px-1 py-0 font-mono text-[10px] font-bold"
                      >
                        {measure.ending.number}.
                      </Badge>
                    )}
                    {measure.repeatEnd && (
                      <Badge
                        variant="secondary"
                        title="反覆終點"
                        className="rounded px-1 py-0 font-mono text-[10px] font-bold"
                      >
                        :|
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="flex h-7 items-center rounded-md border border-border bg-background">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={slotCount <= 1}
                        onClick={() => onSetSlotCount(measure.id, slotCount - 1)}
                        title="減少此小節和弦數"
                        aria-label={`減少第 ${measureNum} 小節和弦數`}
                        className="h-full w-6 rounded-none rounded-l-md text-[#5A5247]"
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="px-1 font-mono text-[11px] font-semibold text-[#5A5247]">
                        {slotCount}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={slotCount >= 4}
                        onClick={() => onSetSlotCount(measure.id, slotCount + 1)}
                        title="增加此小節和弦數（最多 4 個）"
                        aria-label={`增加第 ${measureNum} 小節和弦數`}
                        className="h-full w-6 rounded-none rounded-r-md text-[#5A5247]"
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon-xs"
                      onClick={() => onDeleteMeasure(measure.id)}
                      title="刪除此小節"
                      aria-label={`刪除第 ${measureNum} 小節`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div
                  className={`grid flex-1 gap-1.5 ${
                    slotCount >= 2 ? 'grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {measure.slots.map((slot) => {
                    const trimmedChord = slot.chord.trim();
                    const isValidChord = !trimmedChord || Boolean(parseChord(trimmedChord));

                    return (
                      <div key={slot.id} className="flex flex-col gap-1">
                        <Input
                          value={slot.chord}
                          onChange={(e) =>
                            onUpdateSlot(measure.id, slot.id, { chord: e.target.value })
                          }
                          placeholder="和弦 (如 Em7b5)"
                          aria-label={`第 ${measureNum} 小節和弦`}
                          aria-invalid={!isValidChord}
                          className="h-9 rounded-md px-2 py-1.5 text-base font-bold shadow-none"
                        />
                        <div className="flex items-center gap-1">
                          <Input
                            value={slot.scale}
                            onChange={(e) =>
                              onUpdateSlot(measure.id, slot.id, { scale: e.target.value })
                            }
                            placeholder="Scale 標記"
                            aria-label={`第 ${measureNum} 小節 Scale`}
                            className="h-7 flex-1 rounded-md border-[#E5DEC9] px-2 py-1 text-xs text-[#4A433B] shadow-none focus-visible:border-[#1D4ED8] focus-visible:ring-[#1D4ED8]/20"
                          />
                          {trimmedChord && isValidChord && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => onSelectSlot(measure.id, slot, measureNum)}
                              title="開啟推算空間"
                              aria-label={`開啟第 ${measureNum} 小節推算空間`}
                              className="bg-[#FEF3C7] text-[#B45309] hover:bg-[#FDE68A] hover:text-[#92400E]"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // View / Practice mode: iRealPro-style 4-measure chord row filling allocated height
  const safeIndent = Math.max(0, Math.min(3, indentColumns));
  const rowHasTopMarks = measures.some((m) => Boolean(m.ending || m.rehearsal));

  return (
    <div className="measure-row grid h-full min-h-0 grid-cols-4 items-stretch py-1 sm:py-1.5">
      {safeIndent > 0 &&
        Array.from({ length: safeIndent }).map((_, spacerIdx) => (
          <div key={`spacer-${startMeasureNumber}-${spacerIdx}`} aria-hidden="true" />
        ))}
      {measures.map((measure, idx) => {
        const measureNum = startMeasureNumber + idx;
        const isLastInRow = idx === measures.length - 1;
        const isFinalMeasure = isLastRow && isLastInRow;

        return (
          <ViewMeasureCell
            key={measure.id}
            measure={measure}
            measureNum={measureNum}
            isLastInRow={isLastInRow}
            isFinalMeasure={isFinalMeasure}
            rowHasTopMarks={rowHasTopMarks}
            hideScales={hideScales}
            onSelectSlot={onSelectSlot}
          />
        );
      })}
    </div>
  );
};
