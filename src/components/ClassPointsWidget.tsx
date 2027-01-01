import { Check, Plus, RotateCcw, Settings2, Sparkles, Trophy, X } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import type { ClassPointsRecord } from '../types/classroom'

interface ClassPointsWidgetProps {
  records: ClassPointsRecord[]
  activeRecord: ClassPointsRecord
  positivePulseId: number
  onSelectClass: (className: string) => void
  onAddPoint: () => void
  onUpdateGoal: (goal: number) => void
  onAddClass: (className: string) => void
  onResetDaily: () => void
}

export const ClassPointsWidget: React.FC<ClassPointsWidgetProps> = ({
  records,
  activeRecord,
  positivePulseId,
  onSelectClass,
  onAddPoint,
  onUpdateGoal,
  onAddClass,
  onResetDaily,
}) => {
  const [isPulsing, setIsPulsing] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [newClassName, setNewClassName] = useState('')
  const [goalDraft, setGoalDraft] = useState(String(activeRecord.rewardGoal))

  // Trigger brief, subtle positive animation ONLY when +1 point is added (never on silent Shift+P subtract)
  useEffect(() => {
    if (positivePulseId === 0) return
    const startTimer = window.setTimeout(() => setIsPulsing(true), 0)
    const endTimer = window.setTimeout(() => setIsPulsing(false), 650)
    return () => {
      window.clearTimeout(startTimer)
      window.clearTimeout(endTimer)
    }
  }, [positivePulseId])

  const goal = Math.max(1, activeRecord.rewardGoal)
  const fillPercent = Math.min(100, Math.round((activeRecord.dailyPoints / goal) * 100))
  const goalReached = activeRecord.dailyPoints >= goal

  const handleOpenSettings = () => {
    setGoalDraft(String(activeRecord.rewardGoal))
    setShowSettings((prev) => !prev)
  }

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = Math.max(1, Math.min(100, Math.round(Number(goalDraft) || 10)))
    onUpdateGoal(parsed)
    setShowSettings(false)
  }

  const handleCreateClass = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newClassName.trim()
    if (!trimmed) return
    onAddClass(trimmed)
    setNewClassName('')
    setShowSettings(false)
  }

  return (
    <section
      id="class-points-widget"
      aria-label="מד אנרגיה ונקודות כיתה"
      className={`relative shrink-0 border-b border-slate-800/80 px-3.5 py-2.5 transition-colors duration-300 ${
        isPulsing
          ? 'bg-emerald-500/15'
          : goalReached
            ? 'bg-amber-400/10'
            : 'bg-slate-950/55'
      }`}
    >
      {/* Brief floating +1 positive spark */}
      {isPulsing && (
        <span
          id="class-points-pulse"
          aria-hidden="true"
          className="pointer-events-none absolute top-1.5 left-4 z-20 inline-flex items-center gap-0.5 rounded-full bg-emerald-400 px-2 py-0.5 text-xs font-extrabold text-slate-950 shadow-lg animate-bounce"
        >
          +1
        </span>
      )}

      {/* Top row: Class selector + settings + quick +1 button */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          {goalReached ? (
            <Trophy className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          )}
          <select
            id="select-points-class"
            value={activeRecord.className}
            onChange={(e) => onSelectClass(e.target.value)}
            aria-label="בחירת כיתה לנקודות"
            className="max-w-[116px] truncate rounded-md border border-slate-800 bg-slate-900 px-1.5 py-0.5 text-xs font-bold text-slate-100 focus:border-emerald-400 focus:outline-none cursor-pointer"
          >
            {records.map((r) => (
              <option key={r.className} value={r.className}>
                {r.className}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            id="btn-points-settings"
            type="button"
            onClick={handleOpenSettings}
            title="הגדרות יעד יומי וכיתות"
            className="inline-flex h-6.5 w-6.5 items-center justify-center rounded-md border border-slate-800 bg-slate-900 text-slate-400 hover:text-white transition-colors"
          >
            {showSettings ? <X className="h-3 w-3" /> : <Settings2 className="h-3 w-3" />}
          </button>

          <button
            id="btn-add-class-point"
            type="button"
            onClick={onAddPoint}
            title="הוסף נקודה חיובית לכיתה (P · Shift+P להפחתה שקטה)"
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 border border-emerald-400/45 px-2 py-0.5 text-xs font-extrabold text-emerald-200 hover:bg-emerald-500/30 active:scale-95 transition-all"
          >
            <Plus className="h-3 w-3" />
            <span>1</span>
            <kbd className="rounded bg-slate-950/60 px-1 text-[9px] font-mono-tabular text-emerald-300">
              P
            </kbd>
          </button>
        </div>
      </div>

      {/* Energy Meter Bar + Daily / Cumulative numbers */}
      <div className="mt-2">
        <div className="flex items-baseline justify-between text-[11px] mb-1">
          <span className="font-bold text-slate-200">
            יומי:{' '}
            <span
              id="daily-points-value"
              dir="ltr"
              className={`font-mono-tabular ${goalReached ? 'text-amber-300' : 'text-emerald-300'}`}
            >
              {activeRecord.dailyPoints}/{goal}
            </span>
          </span>

          <span className="text-slate-400">
            מצטבר:{' '}
            <span id="cumulative-points-value" dir="ltr" className="font-mono-tabular font-bold text-slate-200">
              {activeRecord.cumulativePoints}
            </span>
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              goalReached
                ? 'bg-gradient-to-l from-amber-300 to-emerald-400'
                : 'bg-gradient-to-l from-emerald-400 to-sky-400'
            }`}
            style={{ width: `${fillPercent}%` }}
          />
        </div>

        {goalReached && (
          <div className="mt-1 text-[10px] font-bold text-amber-300">
            היעד היומי הושג — כל הכבוד לכיתה!
          </div>
        )}
      </div>

      {/* Inline Settings Drawer (Goal, Add Class, Reset Daily) */}
      {showSettings && (
        <div
          id="class-points-settings"
          className="mt-2.5 space-y-2 rounded-xl border border-slate-800 bg-slate-900/95 p-2.5 text-xs"
        >
          <form onSubmit={handleSaveGoal} className="flex items-center justify-between gap-2">
            <label htmlFor="input-reward-goal" className="text-slate-300 font-medium shrink-0">
              יעד יומי:
            </label>
            <div className="flex items-center gap-1">
              <input
                id="input-reward-goal"
                type="number"
                min={1}
                max={100}
                value={goalDraft}
                onChange={(e) => setGoalDraft(e.target.value)}
                className="w-14 rounded-md border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-center font-mono-tabular text-white focus:border-emerald-400 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                title="שמור יעד"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>

          <form onSubmit={handleCreateClass} className="flex items-center gap-1">
            <input
              id="input-new-class-name"
              type="text"
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              placeholder="הוסף כיתה (למשל: ח׳4)"
              className="flex-1 min-w-0 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newClassName.trim()}
              className="rounded-md bg-slate-800 px-2 py-1 text-xs font-bold text-emerald-300 hover:bg-slate-700 disabled:opacity-40"
            >
              הוסף
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              onResetDaily()
              setShowSettings(false)
            }}
            className="w-full inline-flex items-center justify-center gap-1 rounded-md border border-slate-800 bg-slate-950 py-1 text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            איפוס נקודות יומיות (שומר מצטבר)
          </button>
        </div>
      )}
    </section>
  )
}
