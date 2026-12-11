import React, { useEffect, useMemo, useState } from 'react';
import { Check, Eye, EyeOff, Info } from 'lucide-react';
import { buildScaleDeduction } from '../theory/deduction';
import { formatKeyLabel, formatKeyShortLabel, formatNoteName, SheetKeyName } from '../theory/notes';
import { getScaleSuggestions } from '../theory/scales';
import { ChordSlot } from '../types/sheet';
import { ModalDialog } from './ModalDialog';
import { ScaleDeductionStaff } from './ScaleDeductionStaff';

interface ScaleDeductionModalProps {
  open: boolean;
  sheetKey: SheetKeyName;
  measureNumber: number;
  slot: ChordSlot | null;
  hideScales: boolean;
  onClose: () => void;
  onSaveSlot: (patch: { chord: string; scale: string }) => void;
}

export const ScaleDeductionModal: React.FC<ScaleDeductionModalProps> = ({
  open,
  sheetKey,
  measureNumber,
  slot,
  hideScales,
  onClose,
  onSaveSlot,
}) => {
  const [chordInput, setChordInput] = useState('');
  const [scaleInput, setScaleInput] = useState('');
  const [revealedInPractice, setRevealedInPractice] = useState(false);

  useEffect(() => {
    if (open && slot) {
      setChordInput(slot.chord);
      setScaleInput(slot.scale);
      setRevealedInPractice(false);
    }
  }, [open, slot]);

  const deduction = useMemo(() => {
    if (!chordInput.trim()) return null;
    return buildScaleDeduction(sheetKey, chordInput);
  }, [sheetKey, chordInput]);

  const suggestions = useMemo(() => {
    const rootName = deduction ? formatNoteName(deduction.chord.root) : undefined;
    return getScaleSuggestions(rootName);
  }, [deduction]);

  const handleSave = (nextScale?: string) => {
    const finalScale = nextScale !== undefined ? nextScale : scaleInput;
    onSaveSlot({ chord: chordInput.trim(), scale: finalScale.trim() });
  };

  const showScaleEditor = !hideScales || revealedInPractice;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={chordInput.trim() ? `${chordInput.trim()} — Scale 推算空間` : `第 ${measureNumber} 小節 — 設定和弦與 Scale`}
      subtitle={`第 ${measureNumber} 小節 · 曲子主調性：${formatKeyLabel(sheetKey)}（低音譜號）`}
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-5">
        {/* Top bar: Quick chord edit + parsed chord tones */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5DEC9] bg-[#F7F3EA] px-4 py-3">
          <div className="flex items-center gap-3">
            <label htmlFor="deduction-chord-input" className="text-sm font-semibold text-[#5A5247]">
              和弦
            </label>
            <input
              id="deduction-chord-input"
              type="text"
              value={chordInput}
              onChange={(e) => {
                setChordInput(e.target.value);
                onSaveSlot({ chord: e.target.value.trim(), scale: scaleInput.trim() });
              }}
              placeholder="輸入和弦 (如 Em7b5)"
              className="h-11 w-40 rounded-lg border border-[#D8CEBE] bg-white px-3 text-lg font-bold text-[#1F1D1A] outline-none focus:border-[#B45309]"
            />
          </div>

          {deduction ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium text-[#6B6358]">和弦組成音：</span>
              {deduction.chord.tones.map((t, idx) => (
                <span
                  key={`${t.letterStep}-${idx}`}
                  className="rounded-md bg-[#FEF3C7] px-2.5 py-1 font-mono text-sm font-bold text-[#92400E] ring-1 ring-[#F59E0B]/30"
                >
                  {formatNoteName(t.note)}
                </span>
              ))}
            </div>
          ) : chordInput.trim() ? (
            <span className="text-sm font-medium text-[#B91C1C]">
              無法解析此和弦符號，請確認格式（例如 Em7b5、A7b9、Bbmaj7）
            </span>
          ) : (
            <span className="text-sm text-[#7A7064]">請先輸入和弦以顯示推算五線譜</span>
          )}
        </div>

        {/* Deduction Bass Clef Staff */}
        {deduction && (
          <div className="space-y-2">
            <ScaleDeductionStaff deduction={deduction} />

            {/* Compact legend */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 px-1 text-xs text-[#6B6358]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1D4ED8]" />
                藍色：{formatKeyShortLabel(sheetKey)}調內音與級數
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#B45309]" />
                橘色：和弦根音／取代音與相對音程（疊在一起表示同級數異升降）
              </span>
              <span className="inline-flex items-center gap-1">
                <Info className="h-3.5 w-3.5" />
                後半段補正至八度直接以和弦音取代調內音
              </span>
            </div>
          </div>
        )}

        {/* Scale Tagging Section */}
        <div className="rounded-xl border border-[#E5DEC9] bg-white p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#1F1D1A]">Scale 標記</h2>
            {hideScales && (
              <button
                type="button"
                onClick={() => setRevealedInPractice((v) => !v)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#DDD4C3] bg-[#F7F3EA] px-3.5 text-sm font-semibold text-[#4A433B] hover:bg-[#EFE8DA]"
              >
                {revealedInPractice ? (
                  <>
                    <EyeOff className="h-4 w-4" />
                    重新隱藏答案
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4" />
                    顯示／編輯標記答案
                  </>
                )}
              </button>
            )}
          </div>

          {!showScaleEditor ? (
            <div className="rounded-lg border border-dashed border-[#DDD4C3] bg-[#F7F3EA]/70 px-4 py-5 text-center text-sm text-[#6B6358]">
              練習模式中已隱藏答案 — 請觀察上方橘色那行的音程排列自行推算 Scale，想核對時點擊「顯示／編輯標記答案」。
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={scaleInput}
                  onChange={(e) => {
                    setScaleInput(e.target.value);
                    onSaveSlot({ chord: chordInput.trim(), scale: e.target.value.trim() });
                  }}
                  placeholder="輸入或從下方點選 Scale（例如 E Locrian）"
                  className="h-12 min-w-0 flex-1 rounded-xl border border-[#D8CEBE] bg-[#FDFBF7] px-4 text-base font-semibold text-[#1F1D1A] outline-none focus:border-[#B45309] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    handleSave();
                    onClose();
                  }}
                  className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-xl bg-[#1F1D1A] px-5 text-sm font-semibold text-[#FDFBF7] hover:bg-[#35312C] active:scale-95"
                >
                  <Check className="h-4 w-4" />
                  完成
                </button>
              </div>

              {/* Touch-friendly quick-pick Scale chips */}
              <div>
                <p className="mb-2 text-xs font-medium text-[#7A7064]">常用 Scale 快速選取：</p>
                <div className="flex flex-wrap gap-2">
                  {suggestions.slice(0, 14).map((name) => {
                    const isSelected = scaleInput.trim().toLowerCase() === name.toLowerCase();
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => {
                          setScaleInput(name);
                          handleSave(name);
                        }}
                        className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-sm font-medium transition active:scale-95 ${
                          isSelected
                            ? 'border-[#B45309] bg-[#FEF3C7] text-[#92400E] shadow-xs'
                            : 'border-[#E2D9C8] bg-[#F7F3EA] text-[#3D3730] hover:border-[#CBBFA8] hover:bg-[#EFE8DA]'
                        }`}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalDialog>
  );
};
