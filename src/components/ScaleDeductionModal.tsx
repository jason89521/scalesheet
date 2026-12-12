import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Eye, EyeOff, Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { buildScaleDeduction } from '@/theory/deduction';
import { formatKeyLabel, formatKeyShortLabel, formatNoteName, SheetKeyName } from '@/theory/notes';
import { getScaleSuggestions } from '@/theory/scales';
import { ChordSlot } from '@/types/sheet';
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
  const syncedSlotIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open || !slot) {
      syncedSlotIdRef.current = null;
      return;
    }

    if (syncedSlotIdRef.current !== slot.id) {
      syncedSlotIdRef.current = slot.id;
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5DEC9] bg-background px-4 py-3">
          <div className="flex items-center gap-3">
            <label htmlFor="deduction-chord-input" className="text-sm font-semibold text-[#5A5247]">
              和弦
            </label>
            <Input
              id="deduction-chord-input"
              value={chordInput}
              onChange={(e) => {
                setChordInput(e.target.value);
                onSaveSlot({ chord: e.target.value.trim(), scale: scaleInput.trim() });
              }}
              placeholder="輸入和弦 (如 Em7b5)"
              className="w-40 rounded-lg px-3 text-lg font-bold"
            />
          </div>

          {deduction ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium text-muted-foreground">和弦組成音：</span>
              {deduction.chord.tones.map((t, idx) => (
                <Badge
                  key={`${t.letterStep}-${idx}`}
                  variant="chord"
                  className="px-2.5 py-1 font-mono text-sm font-bold"
                >
                  {formatNoteName(t.note)}
                </Badge>
              ))}
            </div>
          ) : chordInput.trim() ? (
            <span className="text-sm font-medium text-destructive">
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
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 px-1 text-xs text-muted-foreground">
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
            <h2 className="text-base font-bold text-foreground">Scale 標記</h2>
            {hideScales && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setRevealedInPractice((v) => !v)}
                className="h-10 gap-1.5 px-3.5 text-sm"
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
              </Button>
            )}
          </div>

          {!showScaleEditor ? (
            <div className="rounded-lg border border-dashed border-border bg-background/70 px-4 py-5 text-center text-sm text-muted-foreground">
              練習模式中已隱藏答案 — 請觀察上方橘色那行的音程排列自行推算 Scale，想核對時點擊「顯示／編輯標記答案」。
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex gap-2">
                <Input
                  value={scaleInput}
                  onChange={(e) => {
                    setScaleInput(e.target.value);
                    onSaveSlot({ chord: chordInput.trim(), scale: e.target.value.trim() });
                  }}
                  placeholder="輸入或從下方點選 Scale（例如 E Locrian）"
                  className="h-12 flex-1 bg-card px-4 font-semibold focus-visible:bg-white"
                />
                <Button
                  type="button"
                  size="lg"
                  onClick={() => {
                    handleSave();
                    onClose();
                  }}
                  className="gap-1.5"
                >
                  <Check className="h-4 w-4" />
                  完成
                </Button>
              </div>

              {/* Touch-friendly quick-pick Scale chips */}
              <div>
                <p className="mb-2 text-xs font-medium text-[#7A7064]">常用 Scale 快速選取：</p>
                <div className="flex flex-wrap gap-2">
                  {suggestions.slice(0, 14).map((name) => {
                    const isSelected = scaleInput.trim().toLowerCase() === name.toLowerCase();
                    return (
                      <Button
                        key={name}
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setScaleInput(name);
                          handleSave(name);
                        }}
                        className={
                          isSelected
                            ? 'h-auto min-h-10 border-[#B45309] bg-[#FEF3C7] px-3 py-1.5 text-sm font-medium text-[#92400E] shadow-xs hover:bg-[#FDE68A]'
                            : 'h-auto min-h-10 border-[#E2D9C8] bg-background px-3 py-1.5 text-sm font-medium text-[#3D3730] hover:border-[#CBBFA8] hover:bg-secondary'
                        }
                      >
                        {name}
                      </Button>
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
