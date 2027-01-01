import React, { useCallback, useEffect, useState } from 'react'
import type { CalibrationPreset, MarginUnit, SafeAreaMargins } from '../types/classroom'
import { CalibrationPanel } from './CalibrationPanel'

interface SafeAreaFrameProps {
  margins: SafeAreaMargins
  isCalibrating: boolean
  presets: CalibrationPreset[]
  activePresetId: string | null
  onChangeMargins: (next: SafeAreaMargins) => void
  onSwitchUnit: (unit: MarginUnit) => void
  onResetMargins: () => void
  onSelectPreset: (preset: CalibrationPreset) => void
  onSavePreset: (name: string) => void
  onDeletePreset: (id: string) => void
  onCloseCalibration: () => void
  children: React.ReactNode
}

type DragEdge = 'top' | 'bottom' | 'left' | 'right'

export const SafeAreaFrame: React.FC<SafeAreaFrameProps> = ({
  margins,
  isCalibrating,
  presets,
  activePresetId,
  onChangeMargins,
  onSwitchUnit,
  onResetMargins,
  onSelectPreset,
  onSavePreset,
  onDeletePreset,
  onCloseCalibration,
  children,
}) => {
  const [viewportSize, setViewportSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  })
  const [draggingEdge, setDraggingEdge] = useState<DragEdge | null>(null)

  useEffect(() => {
    const onResize = () => {
      setViewportSize({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const startEdgeDrag = useCallback(
    (edge: DragEdge) => (e: React.PointerEvent) => {
      if (!isCalibrating) return
      e.preventDefault()
      setDraggingEdge(edge)
    },
    [isCalibrating],
  )

  useEffect(() => {
    if (!draggingEdge) return

    const handlePointerMove = (e: PointerEvent) => {
      const { width, height } = viewportSize
      const maxPct = 35

      const computeValue = (pxDist: number, totalDim: number) => {
        if (margins.unit === '%') {
          const pct = (pxDist / Math.max(1, totalDim)) * 100
          const clamped = Math.max(0, Math.min(maxPct, pct))
          return Math.round(clamped * 2) / 2
        }
        const maxPx = Math.round(totalDim * 0.35)
        return Math.max(0, Math.min(maxPx, Math.round(pxDist)))
      }

      if (draggingEdge === 'top') {
        onChangeMargins({ ...margins, top: computeValue(e.clientY, height) })
      } else if (draggingEdge === 'bottom') {
        onChangeMargins({ ...margins, bottom: computeValue(height - e.clientY, height) })
      } else if (draggingEdge === 'left') {
        onChangeMargins({ ...margins, left: computeValue(e.clientX, width) })
      } else if (draggingEdge === 'right') {
        onChangeMargins({ ...margins, right: computeValue(width - e.clientX, width) })
      }
    }

    const handlePointerUp = () => setDraggingEdge(null)

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }
  }, [draggingEdge, margins, onChangeMargins, viewportSize])

  const cssUnit = margins.unit
  const frameStyle: React.CSSProperties = {
    top: `${margins.top}${cssUnit}`,
    bottom: `${margins.bottom}${cssUnit}`,
    left: `${margins.left}${cssUnit}`,
    right: `${margins.right}${cssUnit}`,
  }

  return (
    <div id="projector-viewport" className="fixed inset-0 bg-black overflow-hidden">
      {/* Resizable Projector Safe Area */}
      <div
        id="projector-safe-area"
        style={frameStyle}
        className={`absolute flex flex-col overflow-hidden bg-[#0a0f17] transition-[border-color] duration-150 ${
          isCalibrating
            ? 'border-2 border-yellow-400 shadow-[0_0_0_1px_rgba(250,204,21,0.35)]'
            : 'border border-transparent'
        }`}
      >
        {children}

        {/* Calibration overlay edges, corner crosshairs & controls */}
        {isCalibrating && (
          <div className="pointer-events-none absolute inset-0 z-40">
            {/* Subtle dimmed backdrop behind calibration controls */}
            <div className="absolute inset-0 bg-black/35" />

            {/* 4 Corner alignment indicators */}
            <div className="absolute top-0 left-0 h-5 w-5 border-t-4 border-l-4 border-yellow-300" />
            <div className="absolute top-0 right-0 h-5 w-5 border-t-4 border-r-4 border-yellow-300" />
            <div className="absolute bottom-0 left-0 h-5 w-5 border-b-4 border-l-4 border-yellow-300" />
            <div className="absolute bottom-0 right-0 h-5 w-5 border-b-4 border-r-4 border-yellow-300" />

            {/* Interactive drag handles on all 4 yellow edges */}
            <div
              onPointerDown={startEdgeDrag('top')}
              title="גרור להזזת השול העליון"
              className="pointer-events-auto absolute top-0 left-6 right-6 h-3 cursor-ns-resize flex items-center justify-center group"
            >
              <span className="h-1 w-14 rounded-full bg-yellow-400/80 group-hover:bg-yellow-300" />
            </div>
            <div
              onPointerDown={startEdgeDrag('bottom')}
              title="גרור להזזת השול התחתון"
              className="pointer-events-auto absolute bottom-0 left-6 right-6 h-3 cursor-ns-resize flex items-center justify-center group"
            >
              <span className="h-1 w-14 rounded-full bg-yellow-400/80 group-hover:bg-yellow-300" />
            </div>
            <div
              onPointerDown={startEdgeDrag('left')}
              title="גרור להזזת השול השמאלי"
              className="pointer-events-auto absolute left-0 top-6 bottom-6 w-3 cursor-ew-resize flex items-center justify-center group"
            >
              <span className="w-1 h-14 rounded-full bg-yellow-400/80 group-hover:bg-yellow-300" />
            </div>
            <div
              onPointerDown={startEdgeDrag('right')}
              title="גרור להזזת השול הימני"
              className="pointer-events-auto absolute right-0 top-6 bottom-6 w-3 cursor-ew-resize flex items-center justify-center group"
            >
              <span className="w-1 h-14 rounded-full bg-yellow-400/80 group-hover:bg-yellow-300" />
            </div>

            <CalibrationPanel
              margins={margins}
              presets={presets}
              activePresetId={activePresetId}
              viewportSize={viewportSize}
              onChangeMargins={onChangeMargins}
              onSwitchUnit={onSwitchUnit}
              onReset={onResetMargins}
              onSelectPreset={onSelectPreset}
              onSavePreset={onSavePreset}
              onDeletePreset={onDeletePreset}
              onClose={onCloseCalibration}
            />
          </div>
        )}
      </div>
    </div>
  )
}
