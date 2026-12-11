import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  isMinorKey,
  MAJOR_KEYS,
  MINOR_KEYS,
  SheetKeyName,
} from '@/theory/notes';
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
          <Input
            id="sheet-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例如：Autumn Leaves、All The Things You Are"
            autoFocus
            className="h-12 px-4 py-3"
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#3D3730]">曲子主調性</span>
            <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
              <Button
                type="button"
                variant={keyMode === 'major' ? 'key' : 'ghost'}
                size="sm"
                onClick={() => handleSwitchKeyMode('major')}
                className="h-7 rounded-md px-3 text-xs font-bold shadow-none"
              >
                大調 Major
              </Button>
              <Button
                type="button"
                variant={keyMode === 'minor' ? 'key' : 'ghost'}
                size="sm"
                onClick={() => handleSwitchKeyMode('minor')}
                className="h-7 rounded-md px-3 text-xs font-bold shadow-none"
              >
                小調 Minor
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {keyOptions.map((k) => {
              const selected = k === key;
              return (
                <Button
                  key={k}
                  type="button"
                  variant={selected ? 'key' : 'secondary'}
                  size="lg"
                  onClick={() => setKey(k)}
                  className="px-0 text-base font-bold"
                >
                  {k}
                </Button>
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
                <Button
                  key={count}
                  type="button"
                  variant="secondary"
                  onClick={() => setMeasureCount(count)}
                  className={
                    measureCount === count
                      ? 'border-[#B45309] bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A]'
                      : ''
                  }
                >
                  {count} 小節
                </Button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" size="lg" onClick={onClose}>
            取消
          </Button>
          <Button type="submit" size="lg" className="px-6">
            {mode === 'create' ? '建立譜面' : '儲存變更'}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
};
