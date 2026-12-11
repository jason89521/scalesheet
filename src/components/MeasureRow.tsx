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

interface MeasureFitState {
  scaleX: number;
  scaleY: number;
  useEqualGrid: boolean;
  naturalWidths: number[];
  naturalHeights: number[];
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
  const hasRepeatStart = Boolean(measure.repeatStart);
  const hasRepeatEnd = Boolean(measure.repeatEnd);
  const hasDoubleBarStart = !hasRepeatStart && Boolean(measure.doubleBarStart);
  const hasDoubleBarEnd =
    !hasRepeatEnd && !isFinalMeasure && Boolean(measure.doubleBarEnd);
  const ending = measure.ending;
  const rehearsal = measure.rehearsal;
  const leftContentOffset = hasRepeatStart
    ? 'left-3.5'
    : hasDoubleBarStart
      ? 'left-2.5'
      : 'left-1.5';

  const slotsContainerRef = useRef<HTMLDivElement>(null);
  const chordMeasureRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const [fit, setFit] = useState<MeasureFitState>({
    scaleX: 1,
    scaleY: 1,
    useEqualGrid: slotCount <= 2,
    naturalWidths: [],
    naturalHeights: [],
  });

  const slotsSignature = measure.slots.map((s) => s.chord.trim()).join('|');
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

    // Prevent vertical overflow (only reserve extra height when this measure actually displays scales)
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

    setFit((prev) => {
      if (
        prev.scaleX === nextScaleX &&
        prev.scaleY === nextScaleY &&
        prev.useEqualGrid === useEqualGrid &&
        areArraysEqual(prev.naturalWidths, naturalWidths) &&
        areArraysEqual(prev.naturalHeights, naturalHeights)
      ) {
        return prev;
      }
      return {
        scaleX: nextScaleX,
        scaleY: nextScaleY,
        useEqualGrid,
        naturalWidths,
        naturalHeights,
      };
    });
  }, [slotCount, measureHasScale]);

  useLayoutEffect(() => {
    recomputeFit();
  }, [
    recomputeFit,
    slotsSignature,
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

        {/* Subtle measure number */}
        <span
          className={`pointer-events-none absolute top-0 z-10 font-mono text-[10px] leading-none font-medium text-[#A39888] select-none ${leftContentOffset}`}
          aria-hidden="true"
        >
          {measureNum}
        </span>

        {/* Chord slots: equal grid when 1-2 chords fit their halves; proportional flex otherwise */}
        <div
          ref={slotsContainerRef}
          className={
            fit.useEqualGrid
              ? `grid h-full min-h-0 w-full items-stretch ${
                  slotCount === 2 ? 'grid-cols-2 gap-1' : 'grid-cols-1'
                }`
              : `flex h-full min-h-0 w-full items-stretch ${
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

            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => onSelectSlot(measure.id, slot, measureNum)}
                aria-label={
                  trimmedChord
                    ? `第 ${measureNum} 小節 ${trimmedChord}${!hideScales && trimmedScale ? `，${trimmedScale}` : ''}`
                    : `第 ${measureNum} 小節空白`
                }
                className={`group flex h-full min-h-0 flex-col items-start justify-center rounded-lg pt-2 pb-0.5 text-left transition hover:bg-[#F2ECE0]/85 active:scale-[0.98] ${
                  fit.useEqualGrid
                    ? slotCount === 2
                      ? 'min-w-0 w-full px-[3px]'
                      : 'min-w-0 w-full pl-1.5 pr-1'
                    : slotCount === 2
                      ? 'flex-[1_0_auto] px-[3px]'
                      : 'flex-[1_0_auto] px-0.5'
                }`}
              >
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
