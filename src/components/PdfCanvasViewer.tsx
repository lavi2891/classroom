import { ChevronLeft, ChevronRight, FileText, Loader2 } from 'lucide-react'
import * as pdfjsLib from 'pdfjs-dist'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import React, { useEffect, useRef, useState } from 'react'

// Bundle PDF.js worker locally via Vite (100% client-side, no CDN)
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

interface PdfCanvasViewerProps {
  data: Uint8Array
  fileName: string
  page: number
  onChangePage: (page: number) => void
}

interface LoadedPdfState {
  source: Uint8Array
  doc: PDFDocumentProxy | null
  numPages: number
  error: string | null
}

export const PdfCanvasViewer: React.FC<PdfCanvasViewerProps> = ({
  data,
  fileName,
  page,
  onChangePage,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [loaded, setLoaded] = useState<LoadedPdfState | null>(null)
  const [renderError, setRenderError] = useState<string | null>(null)
  const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  })

  const isCurrentData = loaded?.source === data
  const pdfDoc = isCurrentData ? loaded.doc : null
  const numPages = isCurrentData ? loaded.numPages : 1
  const isLoading = !isCurrentData
  const error = isCurrentData ? loaded.error || renderError : null

  // Load PDF document whenever binary data changes
  useEffect(() => {
    let cancelled = false

    // Clone the bytes so PDF.js worker transfer never detaches React state's buffer
    const bytesCopy = new Uint8Array(data)
    const loadingTask = pdfjsLib.getDocument({ data: bytesCopy })

    loadingTask.promise
      .then((doc) => {
        if (cancelled) return
        setLoaded({ source: data, doc, numPages: doc.numPages, error: null })
        setRenderError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setLoaded({
          source: data,
          doc: null,
          numPages: 1,
          error: err instanceof Error ? err.message : 'שגיאה בטעינת קובץ PDF',
        })
      })

    return () => {
      cancelled = true
      loadingTask.destroy().catch(() => {})
    }
  }, [data])

  // Observe container size so PDF scales cleanly across content / split / Quick-Peek modes
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const update = () => {
      const rect = el.getBoundingClientRect()
      setContainerSize({
        width: Math.max(100, Math.floor(rect.width)),
        height: Math.max(100, Math.floor(rect.height)),
      })
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Render active PDF page onto canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current || containerSize.width <= 0 || containerSize.height <= 0) {
      return
    }

    let cancelled = false
    let renderTask: RenderTask | null = null
    const clampedPage = Math.max(1, Math.min(pdfDoc.numPages, page))

    pdfDoc
      .getPage(clampedPage)
      .then((pdfPage) => {
        if (cancelled || !canvasRef.current) return

        const baseViewport = pdfPage.getViewport({ scale: 1 })
        const availableWidth = Math.max(120, containerSize.width - 24)
        const availableHeight = Math.max(120, containerSize.height - 24)

        const scaleX = availableWidth / baseViewport.width
        const scaleY = availableHeight / baseViewport.height
        const fitScale = Math.min(scaleX, scaleY, 2.5)
        const dpr = Math.min(window.devicePixelRatio || 1, 2)

        const displayViewport = pdfPage.getViewport({ scale: fitScale })
        const renderViewport = pdfPage.getViewport({ scale: fitScale * dpr })

        const canvas = canvasRef.current
        const context = canvas.getContext('2d')
        if (!context) return

        canvas.width = Math.floor(renderViewport.width)
        canvas.height = Math.floor(renderViewport.height)
        canvas.style.width = `${Math.floor(displayViewport.width)}px`
        canvas.style.height = `${Math.floor(displayViewport.height)}px`

        renderTask = pdfPage.render({
          canvasContext: context,
          canvas,
          viewport: renderViewport,
        })

        return renderTask.promise
      })
      .catch((err) => {
        if (cancelled) return
        if (
          err &&
          typeof err === 'object' &&
          'name' in err &&
          err.name === 'RenderingCancelledException'
        ) {
          return
        }
        setRenderError('לא ניתן לעבד את עמוד ה-PDF')
      })

    return () => {
      cancelled = true
      renderTask?.cancel()
    }
  }, [pdfDoc, page, containerSize])

  const clampedPage = Math.max(1, Math.min(numPages, page))

  return (
    <div id="pdf-viewer-container" className="flex h-full w-full flex-col overflow-hidden">
      {/* Canvas Stage */}
      <div
        ref={containerRef}
        className="relative flex-1 min-h-0 flex items-center justify-center overflow-auto classroom-scroll p-3 bg-[#070b11]"
      >
        {isLoading && (
          <div className="flex flex-col items-center gap-2 text-slate-300 text-sm">
            <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
            <span>טוען קובץ PDF מקומי...</span>
          </div>
        )}

        {error && !isLoading && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        <canvas
          ref={canvasRef}
          id="pdf-render-canvas"
          className={`rounded-lg shadow-2xl bg-white ${isLoading || error ? 'hidden' : 'block'}`}
        />
      </div>

      {/* Simple Prev / Next PDF Page Controls */}
      <div className="shrink-0 flex items-center justify-between gap-2 border-t border-slate-800/80 bg-[#0d131d] px-4 py-2 text-xs">
        <div className="flex items-center gap-2 min-w-0 text-slate-300">
          <FileText className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          <span className="truncate font-medium">{fileName}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            id="btn-pdf-prev-page"
            type="button"
            onClick={() => onChangePage(Math.max(1, clampedPage - 1))}
            disabled={clampedPage <= 1}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-35 transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5" />
            <span>עמוד קודם</span>
          </button>

          <span id="pdf-page-indicator" className="px-2 font-mono-tabular font-bold text-sky-300">
            עמוד {clampedPage} מתוך {numPages}
          </span>

          <button
            id="btn-pdf-next-page"
            type="button"
            onClick={() => onChangePage(Math.min(numPages, clampedPage + 1))}
            disabled={clampedPage >= numPages}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-35 transition-colors"
          >
            <span>עמוד הבא</span>
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
