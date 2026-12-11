import React from 'react';
import { FileMusic, FileUp, Plus, Trash2 } from 'lucide-react';
import { formatKeyLabel } from '../theory/notes';
import { Sheet } from '../types/sheet';
import { ModalDialog } from './ModalDialog';

interface SheetLibraryModalProps {
  open: boolean;
  sheets: Sheet[];
  activeSheetId: string | null;
  onClose: () => void;
  onSelect: (id: string) => void;
  onCreateNew: () => void;
  onImportMusicXml: () => void;
  onDelete: (id: string) => void;
}

export const SheetLibraryModal: React.FC<SheetLibraryModalProps> = ({
  open,
  sheets,
  activeSheetId,
  onClose,
  onSelect,
  onCreateNew,
  onImportMusicXml,
  onDelete,
}) => {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="我的練習譜庫"
      subtitle="所有譜面皆儲存在本機 IndexedDB，離線亦可隨時存取"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onCreateNew();
            }}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#CBBFA8] bg-[#F7F3EA] text-base font-semibold text-[#3D3730] transition hover:border-[#B45309] hover:bg-[#FEF3C7]/40 hover:text-[#92400E]"
          >
            <Plus className="h-5 w-5" />
            新增空白練習譜
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onImportMusicXml();
            }}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#93C5FD] bg-[#EFF6FF]/70 text-base font-semibold text-[#1E40AF] transition hover:border-[#1D4ED8] hover:bg-[#DBEAFE]/70"
          >
            <FileUp className="h-5 w-5" />
            匯入 MusicXML
          </button>
        </div>

        {sheets.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#7A7064]">目前還沒有任何譜面</p>
        ) : (
          <ul className="space-y-2.5">
            {sheets.map((sheet) => {
              const isActive = sheet.id === activeSheetId;
              return (
                <li
                  key={sheet.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                    isActive
                      ? 'border-[#B45309] bg-[#FEF3C7]/35'
                      : 'border-[#E5DEC9] bg-white hover:border-[#CBBFA8]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(sheet.id);
                      onClose();
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        isActive ? 'bg-[#B45309] text-white' : 'bg-[#F3EDE0] text-[#5A5247]'
                      }`}
                    >
                      <FileMusic className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-base font-bold text-[#1F1D1A]">
                        {sheet.title}
                      </div>
                      <div className="mt-0.5 text-xs text-[#6B6358]">
                        Key: <span className="font-semibold text-[#1D4ED8]">{formatKeyLabel(sheet.key)}</span>
                        {' · '}
                        {sheet.measures.length} 小節
                      </div>
                    </div>
                  </button>

                  {sheets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDelete(sheet.id)}
                      aria-label={`刪除 ${sheet.title}`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-transparent text-[#9C9183] hover:border-[#E5C9C5] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </ModalDialog>
  );
};
