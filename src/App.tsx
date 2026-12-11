import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Pencil,
  Plus,
  Settings2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MeasureRow } from './components/MeasureRow';
import {
  MusicXmlImportErrorState,
  MusicXmlImportModal,
} from './components/MusicXmlImportModal';
import { ScaleDeductionModal } from './components/ScaleDeductionModal';
import { SheetEditorModal } from './components/SheetEditorModal';
import { SheetLibraryModal } from './components/SheetLibraryModal';
import {
  MusicXmlImportError,
  ParsedMusicXmlSheet,
  parseMusicXml,
} from './import/musicXmlParser';
import { deleteSheet, initializeAndListSheets, saveSheet } from './storage/db';
import { useScreenWakeLock } from './hooks/useScreenWakeLock';
import { SheetKeyName } from './theory/notes';
import { ChordSlot, createEmptyMeasure, createId, Measure, Sheet } from './types/sheet';

interface SelectedSlotRef {
  measureId: string;
  slotId: string;
  measureNumber: number;
}

const DESKTOP_MUSICXML_ACCEPT =
  '.musicxml,.xml,application/xml,text/xml,application/vnd.recordare.musicxml+xml';

function getMusicXmlFileAccept(): string {
  if (typeof navigator === 'undefined') return DESKTOP_MUSICXML_ACCEPT;
  const isAppleMobile =
    /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // On iOS/iPadOS, a non-empty `accept` without image/video types skips the
  // Photo Library / Camera action sheet and opens the Files app directly, while
  // `application/octet-stream` maps to `public.data` so `.musicxml` files are
  // not grayed out when no system UTI is registered.
  return isAppleMobile
    ? `${DESKTOP_MUSICXML_ACCEPT},application/octet-stream`
    : DESKTOP_MUSICXML_ACCEPT;
}

const MUSICXML_FILE_ACCEPT = getMusicXmlFileAccept();

export function App() {
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [activeSheetId, setActiveSheetId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [hideScales, setHideScales] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [libraryOpen, setLibraryOpen] = useState(false);
  const [sheetModalMode, setSheetModalMode] = useState<'create' | 'edit' | null>(null);
  const [selectedSlotRef, setSelectedSlotRef] = useState<SelectedSlotRef | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importFileName, setImportFileName] = useState('');
  const [importParsed, setImportParsed] = useState<ParsedMusicXmlSheet | null>(null);
  const [importError, setImportError] = useState<MusicXmlImportErrorState | null>(null);

  useEffect(() => {
    let mounted = true;
    initializeAndListSheets().then((loaded) => {
      if (!mounted) return;
      setSheets(loaded);
      setActiveSheetId(loaded[0]?.id ?? null);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const activeSheet = useMemo(
    () => sheets.find((s) => s.id === activeSheetId) ?? null,
    [sheets, activeSheetId]
  );

  useScreenWakeLock(activeSheet !== null);

  useEffect(() => {
    if (!activeSheet && isFullscreen) {
      setIsFullscreen(false);
    }
  }, [activeSheet, isFullscreen]);

  useEffect(() => {
    if (!isFullscreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        !e.defaultPrevented &&
        selectedSlotRef === null &&
        !libraryOpen &&
        !importModalOpen &&
        sheetModalMode === null
      ) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, selectedSlotRef, libraryOpen, importModalOpen, sheetModalMode]);

  const handleEnterFullscreen = () => {
    if (!activeSheet) return;
    setIsEditMode(false);
    setIsFullscreen(true);
  };

  const persistSheet = useCallback(async (updated: Sheet) => {
    setSheets((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    await saveSheet(updated);
  }, []);

  const handleCreateOrEditSheet = async (data: {
    title: string;
    key: SheetKeyName;
    measureCount: number;
  }) => {
    if (sheetModalMode === 'create') {
      const now = Date.now();
      const measures: Measure[] = Array.from({ length: data.measureCount }, () =>
        createEmptyMeasure()
      );
      const created: Sheet = {
        id: createId(),
        title: data.title,
        key: data.key,
        measures,
        createdAt: now,
        updatedAt: now,
      };
      await saveSheet(created);
      setSheets((prev) => [created, ...prev]);
      setActiveSheetId(created.id);
      setIsEditMode(true);
    } else if (sheetModalMode === 'edit' && activeSheet) {
      await persistSheet({
        ...activeSheet,
        title: data.title,
        key: data.key,
      });
    }
  };

  const handleDeleteSheet = async (id: string) => {
    await deleteSheet(id);
    setSheets((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (activeSheetId === id) {
        setActiveSheetId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleUpdateSlot = useCallback(
    (measureId: string, slotId: string, patch: Partial<Pick<ChordSlot, 'chord' | 'scale'>>) => {
      if (!activeSheet) return;
      const nextMeasures = activeSheet.measures.map((m) => {
        if (m.id !== measureId) return m;
        const nextSlots = m.slots.map((slot) =>
          slot.id === slotId ? { ...slot, ...patch } : slot
        ) as Measure['slots'];
        return { ...m, slots: nextSlots };
      });
      void persistSheet({ ...activeSheet, measures: nextMeasures });
    },
    [activeSheet, persistSheet]
  );

  const handleTriggerImportMusicXml = () => {
    const input = fileInputRef.current;
    if (!input) return;
    input.value = '';
    input.click();
  };

  const handleMusicXmlFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setImportParsed(null);
    setImportError(null);

    if (/\.mxl$/i.test(file.name)) {
      setImportError({
        message: '目前僅支援未壓縮的 .musicxml 或 .xml 檔案，尚未支援壓縮格式（.mxl）。',
        details: [],
      });
      setImportModalOpen(true);
      return;
    }

    if (!/\.(musicxml|xml)$/i.test(file.name)) {
      setImportError({
        message: '不支援的檔案格式，請選擇 .musicxml 或 .xml 檔案。',
        details: [],
      });
      setImportModalOpen(true);
      return;
    }

    try {
      const text = await file.text();
      const fallbackTitle = file.name.replace(/\.(musicxml|xml)$/i, '');
      const parsed = parseMusicXml(text, fallbackTitle);
      setImportParsed(parsed);
      setImportModalOpen(true);
    } catch (err) {
      if (err instanceof MusicXmlImportError) {
        setImportError({ message: err.message, details: err.details });
      } else {
        setImportError({
          message: '讀取或解析檔案時發生錯誤，請確認檔案格式是否為 .musicxml 或 .xml。',
          details: [],
        });
      }
      setImportModalOpen(true);
    }
  };

  const handleConfirmMusicXmlImport = async (data: {
    title: string;
    key: SheetKeyName;
    measures: Measure[];
  }) => {
    const now = Date.now();
    const created: Sheet = {
      id: createId(),
      title: data.title,
      key: data.key,
      measures: data.measures,
      createdAt: now,
      updatedAt: now,
    };
    await saveSheet(created);
    setSheets((prev) => [created, ...prev]);
    setActiveSheetId(created.id);
    setIsEditMode(false);
    setImportModalOpen(false);
    setImportParsed(null);
    setImportError(null);
  };

  const handleSetSlotCount = useCallback(
    (measureId: string, targetCount: number) => {
      if (!activeSheet) return;
      const clamped = Math.max(1, Math.min(4, targetCount));
      const nextMeasures = activeSheet.measures.map((m) => {
        if (m.id !== measureId) return m;
        if (m.slots.length === clamped) return m;
        if (clamped > m.slots.length) {
          const extras = Array.from({ length: clamped - m.slots.length }, () => ({
            id: createId(),
            chord: '',
            scale: '',
          }));
          return { ...m, slots: [...m.slots, ...extras] };
        }
        return { ...m, slots: m.slots.slice(0, clamped) };
      });
      void persistSheet({ ...activeSheet, measures: nextMeasures });
    },
    [activeSheet, persistSheet]
  );

  const handleDeleteMeasure = useCallback(
    (measureId: string) => {
      if (!activeSheet || activeSheet.measures.length <= 1) return;
      const nextMeasures = activeSheet.measures.filter((m) => m.id !== measureId);
      void persistSheet({ ...activeSheet, measures: nextMeasures });
    },
    [activeSheet, persistSheet]
  );

  const handleAddMeasures = (count: number) => {
    if (!activeSheet) return;
    const additions = Array.from({ length: count }, () => createEmptyMeasure());
    void persistSheet({
      ...activeSheet,
      measures: [...activeSheet.measures, ...additions],
    });
  };

  // Chunk measures into rows of up to 4 columns, respecting explicit row breaks and volta indents
  const measureRows = useMemo(() => {
    if (!activeSheet) return [];
    const rows: Array<{ startNum: number; indentColumns: number; measures: Measure[] }> = [];
    let currentMeasures: Measure[] = [];
    let currentStartNum = 1;
    let currentIndent = 0;

    for (let i = 0; i < activeSheet.measures.length; i++) {
      const m = activeSheet.measures[i];
      const shouldBreak =
        currentMeasures.length > 0 &&
        (m.newRow || currentIndent + currentMeasures.length >= 4);

      if (shouldBreak) {
        rows.push({
          startNum: currentStartNum,
          indentColumns: currentIndent,
          measures: currentMeasures,
        });
        currentMeasures = [];
        currentStartNum = i + 1;
        currentIndent = m.indentColumns ?? 0;
      } else if (currentMeasures.length === 0) {
        currentStartNum = i + 1;
        currentIndent = m.indentColumns ?? 0;
      }

      currentMeasures.push(m);
    }

    if (currentMeasures.length > 0) {
      rows.push({
        startNum: currentStartNum,
        indentColumns: currentIndent,
        measures: currentMeasures,
      });
    }

    return rows;
  }, [activeSheet]);

  const activeSelectedSlot = useMemo(() => {
    if (!activeSheet || !selectedSlotRef) return null;
    const m = activeSheet.measures.find((item) => item.id === selectedSlotRef.measureId);
    return m?.slots.find((s) => s.id === selectedSlotRef.slotId) ?? null;
  }, [activeSheet, selectedSlotRef]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F7F3EA] text-[#6B6358]">
        載入譜面中...
      </div>
    );
  }

  return (
    <div
      className={
        isEditMode && !isFullscreen
          ? 'min-h-dvh bg-[#F7F3EA] pb-16 text-[#1F1D1A]'
          : 'flex h-dvh flex-col overflow-hidden bg-[#F7F3EA] text-[#1F1D1A]'
      }
      style={
        isFullscreen
          ? {
              paddingTop: 'env(safe-area-inset-top, 0px)',
              paddingBottom: 'env(safe-area-inset-bottom, 0px)',
              paddingLeft: 'env(safe-area-inset-left, 0px)',
              paddingRight: 'env(safe-area-inset-right, 0px)',
            }
          : undefined
      }
    >
      {/* Sticky iPad-friendly top toolbar */}
      {!isFullscreen && (
        <header className="sticky top-0 z-20 shrink-0 border-b border-[#DDD4C3] bg-[#F7F3EA]/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:px-6 sm:py-3">
            {/* Left: Library + Title + Key badge */}
            <div className="flex min-w-0 items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => setLibraryOpen(true)}
                className="px-3.5"
              >
                <BookOpen className="h-4 w-4 text-[#B45309]" />
                <span>譜庫</span>
                <Badge variant="secondary" className="px-1.5 text-muted-foreground">
                  {sheets.length}
                </Badge>
              </Button>

              {activeSheet && (
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="truncate font-serif text-lg font-bold text-foreground sm:text-2xl">
                      {activeSheet.title}
                    </h1>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSheetModalMode('edit')}
                      title="編輯曲名與調性"
                      className="h-8 gap-1 rounded-lg bg-[#DBEAFE] px-2.5 text-xs font-bold text-[#1D4ED8] hover:bg-[#BFDBFE] hover:text-[#1D4ED8]"
                    >
                      <span>Key: {activeSheet.key}</span>
                      <Settings2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Practice Mode Toggle + Edit Mode Toggle + Fullscreen Toggle */}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant={hideScales ? 'key' : 'outline'}
                size="lg"
                onClick={() => setHideScales((v) => !v)}
                aria-pressed={hideScales}
                className="px-4 font-bold"
              >
                {hideScales ? (
                  <>
                    <EyeOff className="h-4 w-4" />
                    <span>練習模式</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4 text-[#B45309]" />
                    <span>顯示 Scale</span>
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant={isEditMode ? 'accent' : 'outline'}
                size="lg"
                onClick={() => setIsEditMode((v) => !v)}
                aria-pressed={isEditMode}
                className="px-4 font-bold"
              >
                <Pencil className="h-4 w-4" />
                <span>{isEditMode ? '完成編輯' : '編輯譜面'}</span>
              </Button>

              {activeSheet && (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={handleEnterFullscreen}
                  aria-label="進入全螢幕模式"
                  title="全螢幕模式"
                  className="px-3.5 font-bold"
                >
                  <Maximize2 className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                  <span>全螢幕</span>
                </Button>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Main Sheet Canvas */}
      <main
        className={
          isFullscreen
            ? 'flex min-h-0 w-full flex-1 flex-col p-2 sm:p-3'
            : isEditMode
              ? 'mx-auto w-full max-w-[1440px] px-3 pt-4 sm:px-6'
              : 'mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 flex-col px-2.5 py-2.5 sm:px-6 sm:py-3.5'
        }
      >
        {!activeSheet ? (
          <div className="rounded-2xl border border-border bg-card p-12 text-center">
            <p className="text-lg font-semibold text-[#4A433B]">尚未選擇任何練習譜</p>
            <Button
              type="button"
              size="lg"
              onClick={() => setSheetModalMode('create')}
              className="mt-4 px-6"
            >
              <Plus className="h-4 w-4" />
              建立第一份練習譜
            </Button>
          </div>
        ) : (
          <>
            {/* Helpful mode banner or compact fullscreen exit bar */}
            {isFullscreen ? (
              <div className="mb-1.5 flex shrink-0 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsFullscreen(false)}
                  aria-label="退出全螢幕模式"
                  title="退出全螢幕 (Esc)"
                  className="min-w-11 gap-1.5 bg-card/90 px-3 text-xs font-bold"
                >
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                  <span>退出全螢幕</span>
                </Button>
              </div>
            ) : (
              <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#6B6358] sm:text-sm">
                <span>
                  {isEditMode
                    ? '編輯模式：直接輸入和弦與 Scale，或調整每小節 1～4 個和弦（自動儲存至本機）'
                    : '點擊任一和弦即可開啟「雙層疊加五線譜」推算 Scale'}
                </span>
                <span className="font-mono text-xs text-[#8C8275]">
                  共 {activeSheet.measures.length} 小節 · 4/4
                </span>
              </div>
            )}

            {isEditMode && !isFullscreen ? (
              <>
                {measureRows.map((row, idx) => (
                  <MeasureRow
                    key={`${activeSheet.id}-row-${row.startNum}`}
                    measures={row.measures}
                    startMeasureNumber={row.startNum}
                    isLastRow={idx === measureRows.length - 1}
                    hideScales={hideScales}
                    isEditMode={isEditMode}
                    onSelectSlot={(measureId, slot, measureNumber) =>
                      setSelectedSlotRef({ measureId, slotId: slot.id, measureNumber })
                    }
                    onUpdateSlot={handleUpdateSlot}
                    onSetSlotCount={handleSetSlotCount}
                    onDeleteMeasure={handleDeleteMeasure}
                  />
                ))}

                {/* Quick Add Measures Bar in Edit Mode */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-3 rounded-xl border border-dashed border-[#CBBFA8] bg-card/70 p-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleAddMeasures(1)}
                    className="gap-1.5 bg-white"
                  >
                    <Plus className="h-4 w-4" />
                    新增 1 小節
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleAddMeasures(4)}
                    className="gap-1.5 bg-white"
                  >
                    <Plus className="h-4 w-4" />
                    新增 4 小節（一整行）
                  </Button>
                </div>
              </>
            ) : (
              <section
                aria-label={`${activeSheet.title} 和弦譜`}
                className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-xl border border-[#DDD4C3] bg-[#FDFBF7] px-2 py-1.5 shadow-xs sm:px-4 sm:py-2.5"
              >
                <div
                  className="grid flex-1"
                  style={{
                    gridTemplateRows: `repeat(${Math.max(8, measureRows.length)}, minmax(56px, 1fr))`,
                  }}
                >
                  {measureRows.map((row, idx) => (
                    <MeasureRow
                      key={`${activeSheet.id}-row-${row.startNum}`}
                      measures={row.measures}
                      startMeasureNumber={row.startNum}
                      indentColumns={row.indentColumns}
                      isLastRow={idx === measureRows.length - 1}
                      hideScales={hideScales}
                      isEditMode={false}
                      onSelectSlot={(measureId, slot, measureNumber) =>
                        setSelectedSlotRef({ measureId, slotId: slot.id, measureNumber })
                      }
                      onUpdateSlot={handleUpdateSlot}
                      onSetSlotCount={handleSetSlotCount}
                      onDeleteMeasure={handleDeleteMeasure}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* Hidden file input for MusicXML import.
          Desktop filters strictly to MusicXML/XML; iOS/iPadOS adds
          `application/octet-stream` to open the Files app directly (no Photo
          Library prompt) without graying out `.musicxml` files.
          Final extension validation is handled in `handleMusicXmlFileChange`. */}
      <input
        ref={fileInputRef}
        type="file"
        accept={MUSICXML_FILE_ACCEPT}
        onChange={handleMusicXmlFileChange}
        className="hidden"
        aria-hidden="true"
      />

      {/* Modals */}
      <SheetLibraryModal
        open={libraryOpen}
        sheets={sheets}
        activeSheetId={activeSheetId}
        onClose={() => setLibraryOpen(false)}
        onSelect={(id) => {
          setActiveSheetId(id);
          setIsEditMode(false);
        }}
        onCreateNew={() => setSheetModalMode('create')}
        onImportMusicXml={handleTriggerImportMusicXml}
        onDelete={handleDeleteSheet}
      />

      <MusicXmlImportModal
        open={importModalOpen}
        fileName={importFileName}
        parsed={importParsed}
        error={importError}
        onClose={() => setImportModalOpen(false)}
        onPickAnotherFile={handleTriggerImportMusicXml}
        onConfirmImport={handleConfirmMusicXmlImport}
      />

      <SheetEditorModal
        open={sheetModalMode !== null}
        mode={sheetModalMode ?? 'create'}
        initialTitle={sheetModalMode === 'edit' ? activeSheet?.title : ''}
        initialKey={sheetModalMode === 'edit' ? activeSheet?.key : 'Bb'}
        onClose={() => setSheetModalMode(null)}
        onSubmit={handleCreateOrEditSheet}
      />

      {activeSheet && (
        <ScaleDeductionModal
          open={selectedSlotRef !== null && activeSelectedSlot !== null}
          sheetKey={activeSheet.key}
          measureNumber={selectedSlotRef?.measureNumber ?? 1}
          slot={activeSelectedSlot}
          hideScales={hideScales}
          onClose={() => setSelectedSlotRef(null)}
          onSaveSlot={(patch) => {
            if (!selectedSlotRef) return;
            handleUpdateSlot(selectedSlotRef.measureId, selectedSlotRef.slotId, patch);
          }}
        />
      )}
    </div>
  );
}

export default App;
