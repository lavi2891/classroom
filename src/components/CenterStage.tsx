import {
  ArrowLeftRight,
  BookmarkPlus,
  Expand,
  FileText,
  GripVertical,
  Image as ImageIcon,
  Minimize2,
  Trash2,
  Upload,
} from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import type {
  BlockTag,
  DisplayMode,
  DrawingStroke,
  DrawingTool,
  IntermediateResult,
  LessonBlock,
  SplitBlackSide,
  StageMedia,
} from '../types/classroom'
import { DrawingCanvasOverlay } from './DrawingCanvasOverlay'
import { IntermediateResultsBar } from './IntermediateResultsBar'
import { MathContent, MathText } from './MathContent'
import { PdfCanvasViewer } from './PdfCanvasViewer'

interface CenterStageProps {
  block: LessonBlock
  blockIndex: number
  totalBlocks: number
  displayMode: DisplayMode
  isZenMode: boolean
  isQuickPeek: boolean
  splitRatio: number
  splitBlackSide: SplitBlackSide
  textScale: number
  media: StageMedia | null
  showMediaView: boolean
  isDrawingActive: boolean
  drawingTool: DrawingTool
  penColorIndex: 1 | 2 | 3 | 4
  strokes: DrawingStroke[]
  intermediateResults: IntermediateResult[]
  isResultsOpen: boolean
  resultsFocusSignal: number
  fileInputRef: React.RefObject<HTMLInputElement | null>
  onChangeSplitRatio: (ratio: number) => void
  onFlipSplitSide: () => void
  onToggleQuickPeek: () => void
  onUploadFile: (file: File) => void
  onToggleMediaView: () => void
  onRemoveMedia: () => void
  onChangePdfPage: (page: number) => void
  onToggleDrawing: () => void
  onCommitStroke: (stroke: DrawingStroke) => void
  onSelectPenColor: (digit: 1 | 2 | 3 | 4) => void
  onSelectHighlighter: () => void
  onUndoStroke: () => void
  onClearStrokes: () => void
  onOpenResultsBar: () => void
  onCloseResultsBar: () => void
  onAddResult: (text: string) => void
  onUpdateResult: (id: string, text: string) => void
  onDeleteResult: (id: string) => void
  onClearResults: () => void
}

const TAG_STYLES: Record<BlockTag, string> = {
  פתיחה: 'bg-amber-400/15 text-amber-300 border-amber-400/30',
  הקניה: 'bg-sky-400/15 text-sky-300 border-sky-400/30',
  נוסחה: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30',
  דוגמה: 'bg-cyan-400/15 text-cyan-200 border-cyan-400/30',
  תרגול: 'bg-orange-400/15 text-orange-300 border-orange-400/30',
  סיכום: 'bg-slate-400/15 text-slate-200 border-slate-400/30',
}

export const CenterStage: React.FC<CenterStageProps> = ({
  block,
  blockIndex,
  totalBlocks,
  displayMode,
  isZenMode,
  isQuickPeek,
  splitRatio,
  splitBlackSide,
  textScale,
  media,
  showMediaView,
  isDrawingActive,
  drawingTool,
  penColorIndex,
  strokes,
  intermediateResults,
  isResultsOpen,
  resultsFocusSignal,
  fileInputRef,
  onChangeSplitRatio,
  onFlipSplitSide,
  onToggleQuickPeek,
  onUploadFile,
  onToggleMediaView,
  onRemoveMedia,
  onChangePdfPage,
  onToggleDrawing,
  onCommitStroke,
  onSelectPenColor,
  onSelectHighlighter,
  onUndoStroke,
  onClearStrokes,
  onOpenResultsBar,
  onCloseResultsBar,
  onAddResult,
  onUpdateResult,
  onDeleteResult,
  onClearResults,
}) => {
  const splitContainerRef = useRef<HTMLDivElement | null>(null)
  const dragDepthRef = useRef(0)
  const [isDraggingDivider, setIsDraggingDivider] = useState(false)
  const [isDragOverFile, setIsDragOverFile] = useState(false)

  useEffect(() => {
    if (!isDraggingDivider) return

    const handlePointerMove = (e: PointerEvent) => {
      const el = splitContainerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0) return
      const rawLeftPct = ((e.clientX - rect.left) / rect.width) * 100
      const clamped = Math.max(25, Math.min(75, rawLeftPct))
      onChangeSplitRatio(Math.round(clamped * 10) / 10)
    }

    const handlePointerUp = () => setIsDraggingDivider(false)

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }
  }, [isDraggingDivider, onChangeSplitRatio])

  const handleDragEnter = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    dragDepthRef.current += 1
    setIsDragOverFile(true)
  }

  const handleDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
  }

  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) {
      setIsDragOverFile(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    dragDepthRef.current = 0
    setIsDragOverFile(false)

    const files = Array.from(e.dataTransfer.files)
    const supported = files.find(
      (f) =>
        f.type.startsWith('image/') ||
        f.type === 'application/pdf' ||
        f.name.toLowerCase().endsWith('.pdf'),
    )
    if (supported) {
      onUploadFile(supported)
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      onUploadFile(file)
    }
    e.target.value = ''
  }

  const isRenderingMedia = Boolean(media && showMediaView)
  const contentFontSize = `${Math.round(21 * textScale)}px`
  const showEmptyResultsTrigger =
    !isZenMode && intermediateResults.length === 0 && !isResultsOpen

  const renderContentPane = (isCompactSplit: boolean) => (
    <div
      dir="rtl"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex h-full w-full flex-col overflow-hidden bg-[#0a0f17]"
    >
      {/* Hidden local file input for Image / PDF */}
      <input
        ref={fileInputRef}
        id="input-stage-media-file"
        type="file"
        accept="image/*,.pdf,application/pdf"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Quick-Peek Expanded Banner (only shown when KeyQ temporarily expands split mode) */}
      {displayMode === 'split' && isQuickPeek && (
        <div
          id="quick-peek-banner"
          className="shrink-0 flex items-center justify-between gap-2 border-b border-sky-400/35 bg-sky-500/15 px-4 py-1.5 text-xs text-sky-100"
        >
          <div className="flex items-center gap-2 font-bold">
            <Expand className="h-3.5 w-3.5 text-sky-300" />
            <span>מצב הצצה מלאה בשאלה (Quick-Peek)</span>
          </div>
          <button
            id="btn-exit-quick-peek"
            type="button"
            onClick={onToggleQuickPeek}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-2.5 py-1 text-xs font-extrabold text-slate-950 hover:bg-sky-300 transition-colors"
          >
            <Minimize2 className="h-3.5 w-3.5" />
            <span>חזרה לפיצול (Q)</span>
          </button>
        </div>
      )}

      {/* Interactive Stage Surface (Lesson Content OR Image OR PDF) + Drawing Overlay */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {/* Whisper-quiet media controls ONLY when media is loaded (and not in Zen Mode) */}
        {media && !isZenMode && (
          <div className="absolute top-3 right-3 z-25 flex items-center gap-1 rounded-xl border border-slate-800/80 bg-slate-950/75 p-1 opacity-35 hover:opacity-100 backdrop-blur-xs transition-opacity">
            <button
              id="btn-toggle-media-view"
              type="button"
              onClick={onToggleMediaView}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-sky-200 hover:bg-slate-800 transition-colors"
            >
              {media.type === 'pdf' ? (
                <FileText className="h-3.5 w-3.5" />
              ) : (
                <ImageIcon className="h-3.5 w-3.5" />
              )}
              <span>
                {showMediaView ? 'הצג טקסט' : media.type === 'pdf' ? 'הצג PDF' : 'הצג תמונה'}
              </span>
            </button>
            <button
              id="btn-remove-media"
              type="button"
              onClick={onRemoveMedia}
              title="הסר מדיה ממקטע זה"
              className="inline-flex h-6.5 w-6.5 items-center justify-center rounded-lg text-rose-300 hover:bg-rose-500/20 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {isRenderingMedia && media ? (
          media.type === 'image' ? (
            <div
              id="stage-image-container"
              className="flex h-full w-full flex-col items-center justify-center overflow-auto classroom-scroll bg-[#070b11] p-4"
            >
              <img
                id="stage-pasted-image"
                src={media.url}
                alt={media.name}
                draggable={false}
                className="max-h-full max-w-full rounded-xl object-contain shadow-2xl select-none"
              />
            </div>
          ) : (
            <PdfCanvasViewer
              data={media.data}
              fileName={media.name}
              page={media.page}
              onChangePage={onChangePdfPage}
            />
          )
        ) : (
          <div
            className={`h-full overflow-y-auto classroom-scroll ${
              isCompactSplit
                ? 'px-6 py-7 lg:px-8'
                : 'px-8 py-8 lg:px-14 lg:py-11'
            }`}
          >
            <div className={isCompactSplit ? 'max-w-full' : 'mx-auto max-w-4xl'}>
              {/* Clean typographic metadata eyebrow (zero button clutter) */}
              <div className="flex items-center gap-2.5 mb-3">
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                    TAG_STYLES[block.tag]
                  }`}
                >
                  {block.tag}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  מקטע {blockIndex + 1} מתוך {totalBlocks} · {block.minutes} דק׳
                </span>
              </div>

              <h1
                className={`${
                  isCompactSplit ? 'text-2xl lg:text-3xl mb-5' : 'text-3xl lg:text-4xl mb-7'
                } font-extrabold tracking-tight text-white leading-snug`}
              >
                <MathText text={block.title} />
              </h1>

              <div
                style={{
                  fontSize: isCompactSplit
                    ? `${Math.round(18 * textScale)}px`
                    : contentFontSize,
                }}
              >
                <MathContent content={block.content} />
              </div>
            </div>
          </div>
        )}

        {/* Lightweight Whiteboard Drawing Canvas Overlay (toolbar hidden unless KeyW is active) */}
        <DrawingCanvasOverlay
          isActive={isDrawingActive}
          tool={drawingTool}
          penColorIndex={penColorIndex}
          strokes={strokes}
          onCommitStroke={onCommitStroke}
          onSelectPenColor={onSelectPenColor}
          onSelectHighlighter={onSelectHighlighter}
          onUndo={onUndoStroke}
          onClear={onClearStrokes}
          onCloseDrawing={onToggleDrawing}
        />

        {/* Subtle corner button to summon Intermediate Results bar ONLY when empty and not in Zen Mode */}
        {showEmptyResultsTrigger && (
          <button
            id="btn-show-intermediate-results"
            type="button"
            onClick={onOpenResultsBar}
            title="הוסף תוצאות ביניים (I)"
            className="absolute bottom-3 right-3 z-25 inline-flex items-center gap-1.5 rounded-lg border border-slate-800/80 bg-slate-950/65 px-2.5 py-1 text-[11px] font-medium text-slate-400 opacity-30 hover:opacity-100 hover:border-emerald-400/50 hover:text-emerald-200 backdrop-blur-xs transition-all"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            <span>תוצאות ביניים (I)</span>
          </button>
        )}

        {/* Drag-and-Drop Overlay for Images & PDFs */}
        {isDragOverFile && (
          <div
            id="stage-drop-overlay"
            className="pointer-events-none absolute inset-3 z-40 flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-sky-400 bg-slate-950/90 text-center backdrop-blur-xs"
          >
            <Upload className="h-10 w-10 text-sky-400" />
            <div className="text-lg font-extrabold text-white">
              שחררו כאן תמונה או קובץ PDF
            </div>
            <div className="text-xs text-slate-400">
              יוקרן מיד על הבמה המרכזית ויאפשר כתיבה והדגשה מעליו
            </div>
          </div>
        )}
      </div>

      {/* Context-Aware Intermediate Results Bar (completely hidden when empty or in Zen Mode) */}
      {!isZenMode && (
        <IntermediateResultsBar
          results={intermediateResults}
          isExplicitlyOpen={isResultsOpen}
          focusSignal={resultsFocusSignal}
          onAdd={onAddResult}
          onUpdate={onUpdateResult}
          onDelete={onDeleteResult}
          onClearAll={onClearResults}
          onCloseWhenEmpty={onCloseResultsBar}
        />
      )}
    </div>
  )

  // Split mode renders 2 panes UNLESS Quick-Peek (KeyQ) temporarily expands the question full-center
  if (displayMode === 'split' && !isQuickPeek) {
    const leftIsBlack = splitBlackSide === 'left'
    const leftWidthPct = splitRatio
    const rightWidthPct = 100 - splitRatio

    return (
      <main
        id="center-stage-split"
        ref={splitContainerRef}
        dir="ltr"
        className={`flex-1 min-w-0 flex h-full overflow-hidden ${
          isDraggingDivider ? 'select-none cursor-col-resize' : ''
        }`}
      >
        {/* Physical Left Pane */}
        <div style={{ width: `${leftWidthPct}%` }} className="h-full min-w-0 overflow-hidden">
          {leftIsBlack ? (
            <div
              id="split-black-writing-zone"
              aria-label="אזור לוח שחור לכתיבה בטוש מחיק"
              className="h-full w-full bg-black"
            />
          ) : (
            renderContentPane(true)
          )}
        </div>

        {/* Draggable Divider with discreet hover controls */}
        <div
          id="split-divider"
          role="separator"
          aria-orientation="vertical"
          aria-label="מחיצה נגררת לפיצול לוח"
          onPointerDown={(e) => {
            e.preventDefault()
            setIsDraggingDivider(true)
          }}
          onDoubleClick={() => onChangeSplitRatio(50)}
          title="גררו לשינוי רוחב הפיצול · לחיצה כפולה לאיפוס 50/50"
          className={`group relative z-20 flex w-2 shrink-0 cursor-col-resize items-center justify-center transition-colors ${
            isDraggingDivider ? 'bg-amber-400/40' : 'bg-slate-900/90 hover:bg-slate-800'
          } border-x border-slate-800/80`}
        >
          <GripVertical className="h-4 w-4 text-slate-600 group-hover:text-slate-300 transition-colors" />

          {!isZenMode && (
            <div className="absolute bottom-8 flex flex-col gap-1.5 opacity-35 group-hover:opacity-100 hover:opacity-100 transition-opacity">
              <button
                id="btn-quick-peek"
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={onToggleQuickPeek}
                title="הצצה מלאה בשאלה (Q)"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-sky-300 shadow-lg hover:border-sky-400 hover:bg-slate-800 transition-colors"
              >
                <Expand className="h-3.5 w-3.5" />
              </button>
              <button
                id="btn-flip-split-side"
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={onFlipSplitSide}
                title="החלף צד בין הלוח השחור לתוכן"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-amber-300 shadow-lg hover:border-amber-400 hover:bg-slate-800 transition-colors"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Physical Right Pane */}
        <div style={{ width: `${rightWidthPct}%` }} className="h-full min-w-0 overflow-hidden">
          {leftIsBlack ? (
            renderContentPane(true)
          ) : (
            <div
              id="split-black-writing-zone"
              aria-label="אזור לוח שחור לכתיבה בטוש מחיק"
              className="h-full w-full bg-black"
            />
          )}
        </div>
      </main>
    )
  }

  return (
    <main
      id={displayMode === 'split' && isQuickPeek ? 'center-stage-quick-peek' : 'center-stage-content'}
      className="flex-1 min-w-0 h-full overflow-hidden"
    >
      {renderContentPane(false)}
    </main>
  )
}
