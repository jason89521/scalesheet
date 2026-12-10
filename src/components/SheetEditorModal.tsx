import React, { useEffect, useState } from 'react';
import { MAJOR_KEYS, MajorKeyName } from '../theory/notes';
import { ModalDialog } from './ModalDialog';

interface SheetEditorModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialTitle?: string;
  initialKey?: MajorKeyName;
  onClose: () => void;
  onSubmit: (data: { title: string; key: MajorKeyName; measureCount: number }) => void;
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
  const [key, setKey] = useState<MajorKeyName>(initialKey);
  const [measureCount, setMeasureCount] = useState(16);

  useEffect(() => {
    if (open) {
      setTitle(initialTitle);
      setKey(initialKey);
      setMeasureCount(16);
    }
  }, [open, initialTitle, initialKey]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim() || '未命名練習譜';
    onSubmit({ title: cleanTitle, key, measureCount });
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={mode === 'create' ? '新增練習譜' : '編輯譜面資訊'}
      subtitle="MVP 預設為低音譜號（Bass Clef）、4/4 拍、12 大調基底"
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
          <span className="mb-2 block text-sm font-semibold text-[#3D3730]">
            曲子主調性（大調 Key）
          </span>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {MAJOR_KEYS.map((k) => {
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
