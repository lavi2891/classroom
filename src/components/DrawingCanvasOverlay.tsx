import { Eraser, Highlighter, Pen, Trash2, Undo2, X } from 'lucide-react'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  HIGHLIGHTER_COLOR,
  PEN_COLORS,
  type DrawingStroke,
  type DrawingTool,
  type StrokePoint,
} from '../types/classroom'

interface DrawingCanvasOverlayProps {
  isActive: boolean
  tool: DrawingTool
  penColorIndex: 1 | 2 | 3 | 4
  strokes: DrawingStroke[]
  onCommitStroke: (stroke: DrawingStroke) => void
  onSelectPenColor: (digit: 1 | 2 | 3 | 4) => void
  onSelectHighlighter: () => void
  onUndo: () => void
  onClear: () => void
  onCloseDrawing: () => void
}

function drawStrokePath(
  ctx: CanvasRenderingContext2D,
  stroke: DrawingStroke,
  width: number,
  height: number,
) {
  if (stroke.points.length === 0) return

  const scaleFactor = Math.max(0.55, Math.min(1.6, width / 1000))
  ctx.save()
  ctx.globalAlpha = stroke.opacity
  ctx.strokeStyle = stroke.color
  ctx.fillStyle = stroke.color
  ctx.lineWidth = stroke.baseWidth * scaleFactor
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const pts = stroke.points

  if (pts.length === 1) {
    ctx.beginPath()
    ctx.arc(pts[0].x * width, pts[0].y * height, ctx.lineWidth / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    return
  }

  ctx.beginPath()
  ctx.moveTo(pts[0].x * width, pts[0].y * height)

  for (let i = 1; i < pts.length - 1; i++) {
    const currX = pts[i].x * width
    const currY = pts[i].y * height
    const nextX = pts[i + 1].x * width
    const nextY = pts[i + 1].y * height
    const midX = (currX + nextX) / 2
    const midY = (currY + nextY) / 2
    ctx.quadraticCurveTo(currX, currY, midX, midY)
  }

  const last = pts[pts.length - 1]
  ctx.lineTo(last.x * width, last.y * height)
  ctx.stroke()
  ctx.restore()
}

export const DrawingCanvasOverlay: React.FC<DrawingCanvasOverlayProps> = ({
  isActive,
  tool,
  penColorIndex,
  strokes,
  onCommitStroke,
  onSelectPenColor,
  onSelectHighlighter,
  onUndo,
  onClear,
  onCloseDrawing,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const activeStrokeRef = useRef<DrawingStroke | null>(null)
  const [canvasDim, setCanvasDim] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  })

  const redraw = useCallback(
    (inProgress: DrawingStroke | null = activeStrokeRef.current) => {
      const canvas = canvasRef.current
      if (!canvas || canvasDim.width <= 0 || canvasDim.height <= 0) return

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const targetW = Math.floor(canvasDim.width * dpr)
      const targetH = Math.floor(canvasDim.height * dpr)
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, canvasDim.width, canvasDim.height)

      for (const stroke of strokes) {
        drawStrokePath(ctx, stroke, canvasDim.width, canvasDim.height)
      }

      if (inProgress) {
        drawStrokePath(ctx, inProgress, canvasDim.width, canvasDim.height)
      }
    },
    [canvasDim.height, canvasDim.width, strokes],
  )

  useEffect(() => {
    const el = wrapperRef.current
    if (!el) return

    const updateSize = () => {
      const rect = el.getBoundingClientRect()
      setCanvasDim({
        width: Math.max(0, Math.floor(rect.width)),
        height: Math.max(0, Math.floor(rect.height)),
      })
    }

    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    redraw()
  }, [redraw])

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint | null => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isActive || e.button !== 0) return
    e.preventDefault()
    const pt = getNormalizedPoint(e)
    if (!pt) return

    e.currentTarget.setPointerCapture(e.pointerId)

    const penPreset = PEN_COLORS.find((c) => c.digit === penColorIndex) ?? PEN_COLORS[0]
    const isHighlighter = tool === 'highlighter'

    const newStroke: DrawingStroke = {
      id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tool,
      color: isHighlighter ? HIGHLIGHTER_COLOR : penPreset.hex,
      baseWidth: isHighlighter ? 24 : 4.2,
      opacity: isHighlighter ? 0.34 : 0.98,
      points: [pt],
    }

    activeStrokeRef.current = newStroke
    redraw(newStroke)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isActive || !activeStrokeRef.current) return
    e.preventDefault()
    const pt = getNormalizedPoint(e)
    if (!pt) return

    const pts = activeStrokeRef.current.points
    const prev = pts[pts.length - 1]
    // Skip redundant micro-movements for cleaner bezier strokes
    const dx = (pt.x - prev.x) * canvasDim.width
    const dy = (pt.y - prev.y) * canvasDim.height
    if (dx * dx + dy * dy < 3) return

    pts.push(pt)
    redraw(activeStrokeRef.current)
  }

  const finishStroke = () => {
    const finished = activeStrokeRef.current
    if (!finished) return
    activeStrokeRef.current = null
    onCommitStroke(finished)
  }

  return (
    <div ref={wrapperRef} className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      <canvas
        ref={canvasRef}
        id="whiteboard-drawing-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        className={`h-full w-full block ${
          isActive ? 'pointer-events-auto touch-none cursor-crosshair' : 'pointer-events-none'
        }`}
      />

      {/* Subtle border highlight when Drawing Mode is active */}
      {isActive && (
        <div className="pointer-events-none absolute inset-0 border-2 border-sky-400/50" />
      )}

      {/* Compact Floating Whiteboard Drawing Toolbar */}
      {isActive && (
        <div
          id="drawing-toolbar"
          dir="rtl"
          className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-slate-700/90 bg-slate-950/95 px-3 py-2 shadow-2xl backdrop-blur-md"
        >
          <span className="inline-flex items-center gap-1.5 pl-2 border-l border-slate-800 text-[11px] font-bold text-sky-300">
            <Pen className="h-3.5 w-3.5" />
            ציור פעיל
          </span>

          {/* 4 High-Contrast Pen Colors (Digit1 - Digit4) */}
          <div className="flex items-center gap-1">
            {PEN_COLORS.map((preset) => {
              const selected = tool === 'pen' && penColorIndex === preset.digit
              return (
                <button
                  key={preset.digit}
                  id={`btn-pen-color-${preset.digit}`}
                  type="button"
                  onClick={() => onSelectPenColor(preset.digit)}
                  title={`עט ${preset.name} (מקש ${preset.digit})`}
                  className={`relative inline-flex h-8 w-8 items-center justify-center rounded-xl border transition-all ${
                    selected
                      ? 'border-white bg-slate-800 scale-105 shadow-md'
                      : 'border-slate-700/80 bg-slate-900 hover:border-slate-500'
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-full shadow-xs"
                    style={{ backgroundColor: preset.hex }}
                  />
                  <span className="absolute -bottom-1 -left-1 rounded bg-slate-950 px-1 text-[9px] font-mono-tabular font-bold text-slate-300 border border-slate-700">
                    {preset.digit}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Semi-transparent Highlighter */}
          <button
            id="btn-tool-highlighter"
            type="button"
            onClick={onSelectHighlighter}
            title="מרקר שקוף להדגשה (מקש 5)"
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-colors ${
              tool === 'highlighter'
                ? 'border-yellow-300 bg-yellow-400/25 text-yellow-200'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
            }`}
          >
            <Highlighter className="h-3.5 w-3.5 text-yellow-300" />
            <span>מרקר</span>
          </button>

          <div className="h-5 w-px bg-slate-800 mx-0.5" />

          {/* Undo (Ctrl+Z) */}
          <button
            id="btn-drawing-undo"
            type="button"
            onClick={onUndo}
            disabled={strokes.length === 0}
            title="בטל קו אחרון (Ctrl+Z)"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-35 transition-colors"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">בטל</span>
          </button>

          {/* Clear Drawings (Shift+C) */}
          <button
            id="btn-drawing-clear"
            type="button"
            onClick={onClear}
            disabled={strokes.length === 0}
            title="נקה את כל הציורים (Shift+C)"
            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-35 transition-colors"
          >
            {strokes.length > 0 ? <Trash2 className="h-3.5 w-3.5" /> : <Eraser className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">נקה</span>
          </button>

          {/* Exit Drawing Mode (W) */}
          <button
            id="btn-drawing-close"
            type="button"
            onClick={onCloseDrawing}
            title="צא ממצב ציור (W)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )
}
