import React, { useEffect, useState } from 'react';
import {
  isMinorKey,
  MAJOR_KEYS,
  MINOR_KEYS,
  SheetKeyName,
} from '../theory/notes';
import { ModalDialog } from './ModalDialog';

interface SheetEditorModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialTitle?: string;
  initialKey?: SheetKeyName;
  onClose: () => void;
  onSubmit: (data: { title: string; key: SheetKeyName; measureCount: number }) => void;
}

export const SheetEditorModal: React.FC<SheetEditorModalProps> = ({
  open,
  mode,
  initialTitle = '',
  initialKey = 'Bb',
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [key, setKey] = useState<SheetKeyName>(initialKey);
  const [keyMode, setKeyMode] = useState<'major' | 'minor'>(
    isMinorKey(initialKey) ? 'minor' : 'major'
  );
  const [measureCount, setMeasureCount] = useState(16);

  useEffect(() => {
    if (open) {
      setTitle(initialTitle);
      setKey(initialKey);
      setKeyMode(isMinorKey(initialKey) ? 'minor' : 'major');
      setMeasureCount(16);
    }
  }, [open, initialTitle, initialKey]);

  const handleSwitchKeyMode = (nextMode: 'major' | 'minor') => {
    if (nextMode === keyMode) return;
    setKeyMode(nextMode);
    if (nextMode === 'minor') {
      const idx = MAJOR_KEYS.indexOf(key as (typeof MAJOR_KEYS)[number]);
      setKey(MINOR_KEYS[idx >= 0 ? idx : 0]);
    } else {
      const idx = MINOR_KEYS.indexOf(key as (typeof MINOR_KEYS)[number]);
      setKey(MAJOR_KEYS[idx >= 0 ? idx : 0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim() || '未命名練習譜';
    onSubmit({ title: cleanTitle, key, measureCount });
    onClose();
  };

  const keyOptions = keyMode === 'major' ? MAJOR_KEYS : MINOR_KEYS;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={mode === 'create' ? '新增練習譜' : '編輯譜面資訊'}
      subtitle="低音譜號（Bass Clef）、4/4 拍、支援 12 大調與 12 自然小調"
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="sheet-title" className="mb-1.5 block text-sm font-semibold text-[#3D3730]">
            曲名
          </label>
          <input
            id="sheet-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例如：Autumn Leaves、All The Things You Are"
            autoFocus
            className="w-full rounded-xl border border-[#D8CEBE] bg-white px-4 py-3 text-base text-[#1F1D1A] outline-none focus:border-[#B45309] focus:ring-2 focus:ring-[#B45309]/15"
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#3D3730]">曲子主調性</span>
            <div className="inline-flex rounded-lg border border-[#DDD4C3] bg-[#F7F3EA] p-0.5">
              <button
                type="button"
                onClick={() => handleSwitchKeyMode('major')}
                className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                  keyMode === 'major'
                    ? 'bg-[#1D4ED8] text-white shadow-xs'
                    : 'text-[#5A5247] hover:text-[#1F1D1A]'
                }`}
              >
                大調 Major
              </button>
              <button
                type="button"
                onClick={() => handleSwitchKeyMode('minor')}
                className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                  keyMode === 'minor'
                    ? 'bg-[#1D4ED8] text-white shadow-xs'
                    : 'text-[#5A5247] hover:text-[#1F1D1A]'
                }`}
              >
                小調 Minor
              </button>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {keyOptions.map((k) => {
              const selected = k === key;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKey(k)}
                  className={`h-12 rounded-xl border text-base font-bold transition active:scale-95 ${
                    selected
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm'
                      : 'border-[#DDD4C3] bg-[#F7F3EA] text-[#2C2824] hover:bg-[#EFE8DA]'
                  }`}
                >
                  {k}
                </button>
              );
            })}
          </div>
        </div>

        {mode === 'create' && (
          <div>
            <span className="mb-2 block text-sm font-semibold text-[#3D3730]">
              初始小節數（之後可隨時增減）
            </span>
            <div className="grid grid-cols-4 gap-2">
              {[8, 12, 16, 32].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setMeasureCount(count)}
                  className={`h-11 rounded-xl border text-sm font-semibold transition ${
                    measureCount === count
                      ? 'border-[#B45309] bg-[#FEF3C7] text-[#92400E]'
                      : 'border-[#DDD4C3] bg-[#F7F3EA] text-[#4A433B] hover:bg-[#EFE8DA]'
                  }`}
                >
                  {count} 小節
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-12 rounded-xl border border-[#DDD4C3] bg-[#F7F3EA] px-5 text-sm font-semibold text-[#4A433B] hover:bg-[#EFE8DA]"
          >
            取消
          </button>
          <button
            type="submit"
            className="h-12 rounded-xl bg-[#1F1D1A] px-6 text-sm font-semibold text-[#FDFBF7] shadow-sm hover:bg-[#35312C] active:scale-95"
          >
            {mode === 'create' ? '建立譜面' : '儲存變更'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
};
