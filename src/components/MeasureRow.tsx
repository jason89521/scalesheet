import React from 'react';
import { Columns2, Plus, Sparkles, Square, Trash2 } from 'lucide-react';
import { parseChord } from '../theory/chordParser';
import { ChordSlot, Measure } from '../types/sheet';

interface MeasureRowProps {
  measures: Measure[];
  startMeasureNumber: number;
  isLastRow: boolean;
  hideScales: boolean;
  isEditMode: boolean;
  onSelectSlot: (measureId: string, slot: ChordSlot, measureNumber: number) => void;
  onUpdateSlot: (
    measureId: string,
    slotId: string,
    patch: Partial<Pick<ChordSlot, 'chord' | 'scale'>>
  ) => void;
  onToggleSlotCount: (measureId: string) => void;
  onDeleteMeasure: (measureId: string) => void;
}

export const MeasureRow: React.FC<MeasureRowProps> = ({
  measures,
  startMeasureNumber,
  isLastRow,
  hideScales,
  isEditMode,
  onSelectSlot,
  onUpdateSlot,
  onToggleSlotCount,
  onDeleteMeasure,
}) => {
  if (isEditMode) {
    return (
      <div className="mb-3 rounded-xl border border-[#E7DFD1] bg-[#FDFBF7] px-2 py-2.5 shadow-xs sm:px-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {measures.map((measure, idx) => {
            const measureNum = startMeasureNumber + idx;
            return (
              <div
                key={measure.id}
                className="flex flex-col rounded-lg border border-[#E2D9C8] bg-[#FBF8F1] p-2"
              >
                <div className="mb-1.5 flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-semibold text-[#8C8275]">
                    #{measureNum}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleSlotCount(measure.id)}
                      title={
                        measure.slots.length === 1
                          ? '切分為 2 個和弦（各 2 拍）'
                          : '合併為 1 個和弦（4 拍）'
                      }
                      className="flex h-7 items-center gap-1 rounded-md border border-[#DDD4C3] bg-[#F7F3EA] px-1.5 text-[11px] font-medium text-[#5A5247] hover:bg-[#EFE8DA]"
                    >
                      {measure.slots.length === 1 ? (
                        <>
                          <Columns2 className="h-3.5 w-3.5" />
                          <span>2拍</span>
                        </>
                      ) : (
                        <>
                          <Square className="h-3.5 w-3.5" />
                          <span>4拍</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMeasure(measure.id)}
                      title="刪除此小節"
                      className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E5C9C5] bg-[#FDF4F3] text-[#B91C1C] hover:bg-[#FCE8E6]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div
                  className={`grid flex-1 gap-1.5 ${
                    measure.slots.length === 2 ? 'grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {measure.slots.map((slot) => {
                    const trimmedChord = slot.chord.trim();
                    const isValidChord = !trimmedChord || Boolean(parseChord(trimmedChord));

                    return (
                      <div key={slot.id} className="flex flex-col gap-1">
                        <input
                          type="text"
                          value={slot.chord}
                          onChange={(e) =>
                            onUpdateSlot(measure.id, slot.id, { chord: e.target.value })
                          }
                          placeholder="和弦 (如 Em7b5)"
                          aria-label={`第 ${measureNum} 小節和弦`}
                          className={`w-full rounded-md border px-2 py-1.5 text-base font-bold outline-none transition ${
                            isValidChord
                              ? 'border-[#D8CEBE] bg-white text-[#1F1D1A] focus:border-[#B45309]'
                              : 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                          }`}
                        />
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={slot.scale}
                            onChange={(e) =>
                              onUpdateSlot(measure.id, slot.id, { scale: e.target.value })
                            }
                            placeholder="Scale 標記"
                            aria-label={`第 ${measureNum} 小節 Scale`}
                            className="min-w-0 flex-1 rounded-md border border-[#E5DEC9] bg-white px-2 py-1 text-xs text-[#4A433B] outline-none focus:border-[#1D4ED8]"
                          />
                          {trimmedChord && isValidChord && (
                            <button
                              type="button"
                              onClick={() => onSelectSlot(measure.id, slot, measureNum)}
                              title="開啟推算空間"
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#FEF3C7] text-[#B45309] hover:bg-[#FDE68A]"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                            </button>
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
  return (
    <div className="grid h-full min-h-0 grid-cols-4 items-stretch py-1.5 sm:py-2">
      {measures.map((measure, idx) => {
        const measureNum = startMeasureNumber + idx;
        const isLastInRow = idx === measures.length - 1;
        const isFinalMeasure = isLastRow && isLastInRow;
        const isSplit = measure.slots.length === 2;

        return (
          <div
            key={measure.id}
            className={`measure-cell relative flex min-h-0 min-w-0 items-stretch border-l-2 border-[#3D3730]/80 ${
              isFinalMeasure
                ? 'measure-final-barline pr-2'
                : isLastInRow
                  ? 'border-r-2 border-r-[#3D3730]/80'
                  : ''
            }`}
          >
            {/* Subtle measure number in top-left */}
            <span
              className="pointer-events-none absolute top-0.5 left-1.5 z-10 font-mono text-[10px] leading-none font-medium text-[#A39888] select-none"
              aria-hidden="true"
            >
              {measureNum}
            </span>

            {/* Chord slots (1 or 2) */}
            <div
              className={`grid h-full min-h-0 w-full items-stretch ${
                isSplit ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {measure.slots.map((slot) => {
                const trimmedChord = slot.chord.trim();
                const trimmedScale = slot.scale.trim();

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
                    className={`group flex h-full min-h-0 w-full min-w-0 flex-col items-start justify-center rounded-lg pt-3 pb-1 text-left transition hover:bg-[#F2ECE0]/85 active:scale-[0.98] ${
                      isSplit ? 'px-1 sm:px-2' : 'px-2 sm:px-3'
                    }`}
                  >
                    <span
                      className={`chord-symbol-text block max-w-full truncate font-sans font-bold tracking-tight ${
                        trimmedChord ? 'text-[#1F1D1A]' : 'text-[#C4BAAB]'
                      }`}
                    >
                      {trimmedChord || '—'}
                    </span>

                    {!hideScales && (
                      <div className="mt-0.5 w-full min-w-0">
                        {trimmedScale ? (
                          <span className="chord-scale-text inline-block max-w-full truncate rounded bg-[#FEF3C7]/90 px-1.5 py-0.5 font-semibold text-[#92400E] ring-1 ring-[#F59E0B]/25">
                            {trimmedScale}
                          </span>
                        ) : trimmedChord ? (
                          <span className="chord-scale-text inline-flex items-center gap-0.5 text-[#A39888] opacity-0 transition group-hover:opacity-100">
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
        );
      })}
    </div>
  );
};
