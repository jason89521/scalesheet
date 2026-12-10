import React, { useEffect, useRef } from 'react';
import { BarlineType, Renderer, Stave } from 'vexflow';
import { Columns2, EyeOff, Plus, Sparkles, Square, Trash2 } from 'lucide-react';
import { MajorKeyName } from '../theory/notes';
import { parseChord } from '../theory/chordParser';
import { ChordSlot, Measure } from '../types/sheet';

interface MeasureRowProps {
  measures: Measure[];
  startMeasureNumber: number;
  isFirstRow: boolean;
  isLastRow: boolean;
  keySignature: MajorKeyName;
  hideScales: boolean;
  isEditMode: boolean;
  onSelectSlot: (measureId: string, slot: ChordSlot, measureNumber: number) => void;
  onUpdateSlot: (measureId: string, slotId: string, patch: Partial<Pick<ChordSlot, 'chord' | 'scale'>>) => void;
  onToggleSlotCount: (measureId: string) => void;
  onDeleteMeasure: (measureId: string) => void;
}

const LOGICAL_WIDTH = 1040;
const LOGICAL_HEIGHT = 86;
const FIRST_MEASURE_EXTRA = 95; // Extra room for Bass Clef + Key Sig (+ 4/4 on row 0)

export const MeasureRow: React.FC<MeasureRowProps> = ({
  measures,
  startMeasureNumber,
  isFirstRow,
  isLastRow,
  keySignature,
  hideScales,
  isEditMode,
  onSelectSlot,
  onUpdateSlot,
  onToggleSlotCount,
  onDeleteMeasure,
}) => {
  const staffRef = useRef<HTMLDivElement>(null);

  // Compute exact proportional widths for 4 slots so chords align with VexFlow barlines
  const totalBars = 4;
  const remainingWidth = LOGICAL_WIDTH - FIRST_MEASURE_EXTRA - 20;
  const normalBarWidth = remainingWidth / totalBars;
  const firstBarWidth = normalBarWidth + FIRST_MEASURE_EXTRA;

  useEffect(() => {
    const container = staffRef.current;
    if (!container) return;
    container.innerHTML = '';

    const renderer = new Renderer(container, Renderer.Backends.SVG);
    renderer.resize(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    const ctx = renderer.getContext();

    let x = 10;
    for (let i = 0; i < measures.length; i++) {
      const width = i === 0 ? firstBarWidth : normalBarWidth;
      const stave = new Stave(x, -6, width);
      if (i === 0) {
        stave.addClef('bass');
        if (keySignature !== 'C') {
          stave.addKeySignature(keySignature);
        }
        if (isFirstRow) {
          stave.addTimeSignature('4/4');
        }
      }
      if (isLastRow && i === measures.length - 1) {
        stave.setEndBarType(BarlineType.END);
      }
      stave.setContext(ctx).draw();
      x += width;
    }

    container.style.width = '100%';
    container.style.height = 'auto';

    const svg = container.querySelector('svg');
    if (svg) {
      svg.setAttribute('viewBox', `0 0 ${LOGICAL_WIDTH} ${LOGICAL_HEIGHT}`);
      svg.setAttribute('width', '100%');
      svg.removeAttribute('height');
      svg.style.display = 'block';
      svg.style.width = '100%';
      svg.style.maxWidth = '100%';
      svg.style.height = 'auto';
    }
  }, [measures.length, keySignature, isFirstRow, isLastRow, firstBarWidth, normalBarWidth]);

  // Calculate percentage grid template matching VexFlow staves
  const firstPct = (firstBarWidth / LOGICAL_WIDTH) * 100;
  const normalPct = (normalBarWidth / LOGICAL_WIDTH) * 100;
  const leftPadPct = (10 / LOGICAL_WIDTH) * 100;
  const clefOffsetPct = (FIRST_MEASURE_EXTRA / firstBarWidth) * 100;

  return (
    <div className="mb-5 rounded-xl border border-[#E7DFD1]/80 bg-[#FDFBF7] px-2 pt-3 pb-2 shadow-xs sm:px-3">
      {/* Chord & Scale header row aligned with VexFlow measures */}
      <div
        className="grid items-stretch"
        style={{
          paddingLeft: `${leftPadPct}%`,
          paddingRight: `${leftPadPct}%`,
          gridTemplateColumns: `${firstPct}% ${normalPct}% ${normalPct}% ${normalPct}%`,
        }}
      >
        {measures.map((measure, idx) => {
          const measureNum = startMeasureNumber + idx;
          const isFirstInRow = idx === 0;

          return (
            <div
              key={measure.id}
              className="relative flex flex-col border-l border-dashed border-[#DDD4C3] first:border-l-0"
              style={{
                paddingLeft: isFirstInRow ? `${clefOffsetPct}%` : '6px',
                paddingRight: '6px',
              }}
            >
              {/* Measure number & edit controls */}
              <div className="mb-1 flex items-center justify-between gap-1">
                <span className="font-mono text-xs font-semibold text-[#8C8275]">
                  {measureNum}
                </span>
                {isEditMode && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleSlotCount(measure.id)}
                      title={measure.slots.length === 1 ? '切分為 2 個和弦（各 2 拍）' : '合併為 1 個和弦（4 拍）'}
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
                )}
              </div>

              {/* Chord slots (1 or 2) */}
              <div
                className={`grid flex-1 gap-1.5 ${
                  measure.slots.length === 2 ? 'grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {measure.slots.map((slot) => {
                  const trimmedChord = slot.chord.trim();
                  const isValidChord = !trimmedChord || Boolean(parseChord(trimmedChord));

                  if (isEditMode) {
                    return (
                      <div
                        key={slot.id}
                        className="flex flex-col gap-1 rounded-lg border border-[#DDD4C3] bg-[#FBF8F1] p-1.5"
                      >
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
                  }

                  // Practice / View Mode — big iPad-friendly touch button
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => onSelectSlot(measure.id, slot, measureNum)}
                      className="group flex min-h-[76px] flex-col items-start justify-between rounded-xl border border-transparent px-2.5 py-2 text-left transition hover:border-[#D8CEBE] hover:bg-[#F5EFE3] active:scale-[0.98]"
                    >
                      <span
                        className={`font-serif text-xl leading-tight font-bold tracking-tight sm:text-2xl ${
                          trimmedChord ? 'text-[#1F1D1A]' : 'text-[#B5AA9B]'
                        }`}
                      >
                        {trimmedChord || '—'}
                      </span>

                      <div className="mt-1.5 w-full">
                        {hideScales ? (
                          trimmedChord ? (
                            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#E2D9C8] bg-[#F2ECE0] px-2 py-0.5 text-xs font-medium text-[#7A7064] group-hover:border-[#CBBFA8] group-hover:text-[#4A433B]">
                              <EyeOff className="h-3 w-3 shrink-0" />
                              {measure.slots.length === 2 ? '推算' : '推算 Scale'}
                            </span>
                          ) : null
                        ) : slot.scale.trim() ? (
                          <span className="inline-block max-w-full truncate rounded-md bg-[#FEF3C7]/90 px-2 py-0.5 text-xs font-semibold text-[#92400E] ring-1 ring-[#F59E0B]/30 sm:text-sm">
                            {slot.scale}
                          </span>
                        ) : trimmedChord ? (
                          <span className="inline-flex items-center gap-0.5 text-xs text-[#9C9183] group-hover:text-[#B45309]">
                            <Plus className="h-3 w-3" />
                            標記 Scale
                          </span>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bass Clef VexFlow Staff */}
      <div ref={staffRef} className="mt-0.5 w-full select-none" aria-hidden="true" />
    </div>
  );
};
