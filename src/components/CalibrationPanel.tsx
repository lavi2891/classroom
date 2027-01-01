import { Check, Minus, Plus, RotateCcw, Save, SlidersHorizontal, Trash2, X } from 'lucide-react'
import React, { useState } from 'react'
import type { CalibrationPreset, MarginUnit, SafeAreaMargins } from '../types/classroom'

interface CalibrationPanelProps {
  margins: SafeAreaMargins
  presets: CalibrationPreset[]
  activePresetId: string | null
  viewportSize: { width: number; height: number }
  onChangeMargins: (next: SafeAreaMargins) => void
  onSwitchUnit: (unit: MarginUnit) => void
  onReset: () => void
  onSelectPreset: (preset: CalibrationPreset) => void
  onSavePreset: (name: string) => void
  onDeletePreset: (id: string) => void
  onClose: () => void
}

const EDGES: {
  key: 'top' | 'bottom' | 'right' | 'left'
  label: string
}[] = [
  { key: 'top', label: 'שוליים עליונים' },
  { key: 'bottom', label: 'שוליים תחתונים' },
  { key: 'right', label: 'שוליים ימניים' },
  { key: 'left', label: 'שוליים שמאליים' },
]

export const CalibrationPanel: React.FC<CalibrationPanelProps> = ({
  margins,
  presets,
  activePresetId,
  viewportSize,
  onChangeMargins,
  onSwitchUnit,
  onReset,
  onSelectPreset,
  onSavePreset,
  onDeletePreset,
  onClose,
}) => {
  const [roomName, setRoomName] = useState('')
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  const maxForEdge = (edge: 'top' | 'bottom' | 'left' | 'right') => {
    if (margins.unit === '%') return 35
    const dim = edge === 'top' || edge === 'bottom' ? viewportSize.height : viewportSize.width
    return Math.max(80, Math.round(dim * 0.35))
  }

  const step = margins.unit === '%' ? 0.5 : 4

  const updateEdge = (edge: 'top' | 'bottom' | 'left' | 'right', rawValue: number) => {
    const max = maxForEdge(edge)
    const clamped = Math.max(0, Math.min(max, Number.isFinite(rawValue) ? rawValue : 0))
    const rounded = margins.unit === '%' ? Math.round(clamped * 2) / 2 : Math.round(clamped)
    onChangeMargins({ ...margins, [edge]: rounded })
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = roomName.trim()
    if (!trimmed) return
    onSavePreset(trimmed)
    setSavedNotice(`נשמר: ${trimmed}`)
    setRoomName('')
    window.setTimeout(() => setSavedNotice(null), 2200)
  }

  const effectiveWidth =
    margins.unit === '%'
      ? Math.round(viewportSize.width * (1 - (margins.left + margins.right) / 100))
      : Math.max(0, Math.round(viewportSize.width - margins.left - margins.right))
  const effectiveHeight =
    margins.unit === '%'
      ? Math.round(viewportSize.height * (1 - (margins.top + margins.bottom) / 100))
      : Math.max(0, Math.round(viewportSize.height - margins.top - margins.bottom))

  return (
    <div
      id="calibration-panel"
      className="pointer-events-auto absolute top-1/2 left-1/2 z-50 w-[min(560px,92%)] max-h-[90%] -translate-x-1/2 -translate-y-1/2 overflow-y-auto classroom-scroll rounded-2xl border border-yellow-400/50 bg-slate-950/95 p-5 shadow-2xl backdrop-blur-md"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-yellow-400/15 text-yellow-300 border border-yellow-400/30">
            <SlidersHorizontal className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">כיול אזור בטוח למקרן</h2>
            <p className="text-xs text-slate-400">
              גררו את המסגרת הצהובה או כוונו שוליים — השטח בחוץ נשאר שחור מוחלט (#000000)
            </p>
          </div>
        </div>
        <button
          id="btn-close-calibration"
          type="button"
          onClick={onClose}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          title="סיום כיול (Esc)"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Unit switcher & live resolution readout */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900/90 px-3.5 py-2.5 border border-slate-800">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span>אזור פעיל:</span>
          <span dir="ltr" className="font-mono-tabular font-semibold text-yellow-300">
            {effectiveWidth} × {effectiveHeight} px
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-800 text-xs">
            <button
              id="btn-unit-percent"
              type="button"
              onClick={() => onSwitchUnit('%')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                margins.unit === '%'
                  ? 'bg-yellow-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              אחוזים (%)
            </button>
            <button
              id="btn-unit-px"
              type="button"
              onClick={() => onSwitchUnit('px')}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                margins.unit === 'px'
                  ? 'bg-yellow-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              פיקסלים (px)
            </button>
          </div>
          <button
            id="btn-reset-calibration"
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            איפוס
          </button>
        </div>
      </div>

      {/* 4 Edge Controls */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {EDGES.map(({ key, label }) => {
          const val = margins[key]
          const max = maxForEdge(key)
          return (
            <div
              key={key}
              className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 space-y-2"
            >
              <div className="flex items-center justify-between">
                <label htmlFor={`cal-${key}`} className="text-xs font-semibold text-slate-200">
                  {label}
                </label>
                <div className="flex items-center gap-1" dir="ltr">
                  <button
                    type="button"
                    onClick={() => updateEdge(key, val - step)}
                    className="inline-flex h-6 w-6 items-center justify-center rounded bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                    aria-label={`הקטן ${label}`}
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <input
                    id={`cal-${key}`}
                    type="number"
                    min={0}
                    max={max}
                    step={step}
                    value={val}
                    onChange={(e) => updateEdge(key, Number(e.target.value))}
                    className="w-14 rounded bg-slate-950 border border-slate-700 px-1.5 py-0.5 text-center text-xs font-mono-tabular text-yellow-300 focus:border-yellow-400 focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-400 w-4">{margins.unit}</span>
                  <button
                    type="button"
                    onClick={() => updateEdge(key, val + step)}
                    className="inline-flex h-6 w-6 items-center justify-center rounded bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                    aria-label={`הגדל ${label}`}
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <input
                type="range"
                dir="ltr"
                min={0}
                max={max}
                step={step}
                value={val}
                onChange={(e) => updateEdge(key, Number(e.target.value))}
                className="calibration-slider w-full h-1.5 cursor-pointer"
                aria-label={label}
              />
            </div>
          )
        })}
      </div>

      {/* Room Presets (localStorage) */}
      <div className="mt-5 border-t border-slate-800 pt-4">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-bold text-slate-200">
            פרופילי כיתות שמורים (מעבר בקליק אחד)
          </h3>
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              {savedNotice}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => {
            const isActive = preset.id === activePresetId
            return (
              <div
                key={preset.id}
                className={`group inline-flex items-center rounded-xl border text-xs transition-colors ${
                  isActive
                    ? 'border-yellow-400/70 bg-yellow-400/15 text-yellow-200'
                    : 'border-slate-700/80 bg-slate-900 text-slate-200 hover:border-slate-500'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className="px-3 py-1.5 font-medium flex items-center gap-1.5"
                >
                  <span>{preset.name}</span>
                  <span dir="ltr" className="text-[10px] font-mono-tabular text-slate-400">
                    {preset.margins.top}/{preset.margins.right}/{preset.margins.bottom}/
                    {preset.margins.left}
                    {preset.margins.unit}
                  </span>
                </button>
                {presets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeletePreset(preset.id)}
                    className="pl-2 pr-1.5 py-1.5 text-slate-500 hover:text-rose-400 transition-colors"
                    title={`מחק פרופיל ${preset.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )
          })}
        </div>

        {/* Save new preset form */}
        <form onSubmit={handleSave} className="mt-3 flex items-center gap-2">
          <input
            id="input-room-preset-name"
            type="text"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            placeholder="שם כיתה לשמירה (למשל: כיתה 204)"
            className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-yellow-400 focus:outline-none"
          />
          <button
            id="btn-save-room-preset"
            type="submit"
            disabled={!roomName.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-yellow-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Save className="h-4 w-4" />
            שמור חדר
          </button>
        </form>
      </div>

      {/* Footer */}
      <div className="mt-4 flex justify-end border-t border-slate-800 pt-3">
        <button
          id="btn-done-calibration"
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 transition-colors"
        >
          <Check className="h-4 w-4 text-yellow-400" />
          סיום כיול
        </button>
      </div>
    </div>
  )
}
