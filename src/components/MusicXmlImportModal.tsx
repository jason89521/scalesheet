import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Music2 } from 'lucide-react';
import { ParsedMusicXmlSheet } from '../import/musicXmlParser';
import {
  formatKeyLabel,
  isMinorKey,
  MAJOR_KEYS,
  MINOR_KEYS,
  SheetKeyName,
} from '../theory/notes';
import { Measure } from '../types/sheet';
import { ModalDialog } from './ModalDialog';

export interface MusicXmlImportErrorState {
  message: string;
  details: string[];
}

interface MusicXmlImportModalProps {
  open: boolean;
  fileName: string;
  parsed: ParsedMusicXmlSheet | null;
  error: MusicXmlImportErrorState | null;
  onClose: () => void;
  onPickAnotherFile: () => void;
  onConfirmImport: (data: { title: string; key: SheetKeyName; measures: Measure[] }) => void;
}

export const MusicXmlImportModal: React.FC<MusicXmlImportModalProps> = ({
  open,
  fileName,
  parsed,
  error,
  onClose,
  onPickAnotherFile,
  onConfirmImport,
}) => {
  const [title, setTitle] = useState('');
  const [key, setKey] = useState<SheetKeyName>('C');
  const [keyMode, setKeyMode] = useState<'major' | 'minor'>('major');

  useEffect(() => {
    if (open && parsed) {
      setTitle(parsed.title);
      setKey(parsed.key);
      setKeyMode(isMinorKey(parsed.key) ? 'minor' : 'major');
    }
  }, [open, parsed]);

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
    if (!parsed) return;
    onConfirmImport({
      title: title.trim() || '未命名匯入譜',
      key,
      measures: parsed.measures,
    });
  };

  const keyOptions = keyMode === 'major' ? MAJOR_KEYS : MINOR_KEYS;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={error ? '無法匯入 MusicXML' : '確認匯入 MusicXML'}
      subtitle={fileName ? `來源檔案：${fileName}` : undefined}
      maxWidthClass="max-w-xl"
    >
      {error ? (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#E5C9C5] bg-[#FEF2F2] p-4">
            <div className="flex items-start gap-2.5 text-[#991B1B]">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="min-w-0 space-y-2">
                <p className="text-sm font-bold">{error.message}</p>
                {error.details.length > 0 && (
                  <ul className="max-h-52 list-disc space-y-1 overflow-y-auto pl-4 text-xs text-[#7F1D1D]">
                    {error.details.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-[#DDD4C3] bg-[#F7F3EA] px-5 text-sm font-semibold text-[#4A433B] hover:bg-[#EFE8DA]"
            >
              關閉
            </button>
            <button
              type="button"
              onClick={onPickAnotherFile}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1F1D1A] px-5 text-sm font-semibold text-[#FDFBF7] hover:bg-[#35312C] active:scale-95"
            >
              <FileUp className="h-4 w-4" />
              重新選擇檔案
            </button>
          </div>
        </div>
      ) : parsed ? (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Parsed summary banner */}
          <div className="rounded-xl border border-[#E2D9C8] bg-[#F7F3EA] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1F1D1A]">
                <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
                <span>解析成功，共 {parsed.measures.length} 小節 · {parsed.chordCount} 個和弦</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                <span className="rounded-md bg-[#DBEAFE] px-2 py-0.5 text-[#1D4ED8]">
                  {formatKeyLabel(key)}
                </span>
                {parsed.hasRepeats && (
                  <span className="rounded-md bg-[#EFE8DA] px-2 py-0.5 text-[#3D3730]">
                    含反覆記號 |: :|
                  </span>
                )}
                {parsed.hasEndings && (
                  <span className="rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[#92400E]">
                    含一二房 1. 2.
                  </span>
                )}
              </div>
            </div>

            {/* First 4 measures preview */}
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              {parsed.measures.slice(0, 4).map((m, idx) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-[#E2D9C8] bg-white px-2 py-1.5 text-xs"
                >
                  <div className="font-mono text-[10px] text-[#8C8275]">#{idx + 1}</div>
                  <div className="truncate font-bold text-[#1F1D1A]">
                    {m.slots.map((s) => s.chord || '—').join('  ')}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 flex items-center gap-1 text-xs text-[#6B6358]">
              <Music2 className="h-3.5 w-3.5 shrink-0" />
              匯入後所有 Scale 欄位預設留空，可點擊和弦進行五線譜推算。
            </p>
          </div>

          <div>
            <label
              htmlFor="import-sheet-title"
              className="mb-1.5 block text-sm font-semibold text-[#3D3730]"
            >
              曲名
            </label>
            <input
              id="import-sheet-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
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
                    className={`h-11 rounded-xl border text-sm font-bold transition active:scale-95 ${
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

          <div className="flex items-center justify-end gap-3 pt-1">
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
              確認匯入
            </button>
          </div>
        </form>
      ) : null}
    </ModalDialog>
  );
};
