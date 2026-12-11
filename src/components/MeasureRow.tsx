import React from 'react';
import { Minus, Plus, Sparkles, Trash2 } from 'lucide-react';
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

function getViewSlotGridClass(count: number): string {
  if (count <= 1) return 'grid-cols-1';
  if (count === 2) return 'grid-cols-2';
  if (count === 3) return 'grid-cols-3';
  return 'grid-cols-4';
}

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
    <div className="measure-row grid h-full min-h-0 grid-cols-4 items-stretch py-1.5 sm:py-2">
      {safeIndent > 0 &&
        Array.from({ length: safeIndent }).map((_, spacerIdx) => (
          <div key={`spacer-${startMeasureNumber}-${spacerIdx}`} aria-hidden="true" />
        ))}
      {measures.map((measure, idx) => {
        const measureNum = startMeasureNumber + idx;
        const isLastInRow = idx === measures.length - 1;
        const isFinalMeasure = isLastRow && isLastInRow;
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

        return (
          <div key={measure.id} className="flex min-h-0 min-w-0 flex-col">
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
                className={`pointer-events-none absolute top-0.5 z-10 font-mono text-[10px] leading-none font-medium text-[#A39888] select-none ${leftContentOffset}`}
                aria-hidden="true"
              >
                {measureNum}
              </span>

              {/* Chord slots (1-2 equal grid; 3-4 content-proportional flex to borrow space from shorter slots) */}
              <div
                className={
                  slotCount >= 3
                    ? 'flex h-full min-h-0 w-full items-stretch gap-0.5 px-0.5'
                    : `grid h-full min-h-0 w-full items-stretch ${getViewSlotGridClass(slotCount)}`
                }
              >
                {measure.slots.map((slot) => {
                  const trimmedChord = slot.chord.trim();
                  const trimmedScale = slot.scale.trim();
                  const displayScale = formatScaleForSheet(trimmedScale, slotCount);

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
                      className={`group flex h-full min-h-0 min-w-0 flex-col items-start justify-center rounded-lg pt-3 pb-1 text-left transition hover:bg-[#F2ECE0]/85 active:scale-[0.98] ${
                        slotCount >= 3
                          ? 'flex-[1_1_auto] px-0.5'
                          : slotCount === 2
                            ? 'w-full px-1 sm:px-1.5'
                            : 'w-full px-2 sm:px-3'
                      }`}
                    >
                      <span
                        className={`chord-symbol-text block max-w-full shrink-0 truncate font-sans font-bold tracking-tight ${
                          trimmedChord ? 'text-[#1F1D1A]' : 'text-[#C4BAAB]'
                        }`}
                      >
                        {trimmedChord || '—'}
                      </span>

                      {!hideScales && (
                        <div className="mt-0.5 flex w-full min-w-0 shrink-0 items-center">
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
      })}
    </div>
  );
};
