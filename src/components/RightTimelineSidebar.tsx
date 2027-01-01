import {
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Eye,
  ListOrdered,
  Minus,
  PanelRightClose,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react'
import React from 'react'
import type {
  ClassPointsRecord,
  LessonBlock,
  RightSidebarDensity,
  TimelineRevealMode,
} from '../types/classroom'
import { computeScheduleStatus, formatClockHHMM, formatCountdown } from '../utils/time'
import { ClassPointsWidget } from './ClassPointsWidget'
import { MathText } from './MathContent'

interface RightTimelineSidebarProps {
  density: RightSidebarDensity
  blocks: LessonBlock[]
  activeBlockIndex: number
  remainingSeconds: number
  isTimerRunning: boolean
  now: Date
  bellTime: string
  revealMode: TimelineRevealMode
  classPointsRecords: ClassPointsRecord[]
  activeClassPoints: ClassPointsRecord
  pointsPulseId: number
  onCycleDensity: () => void
  onSelectClass: (className: string) => void
  onAddClassPoint: () => void
  onUpdatePointsGoal: (goal: number) => void
  onAddClassRecord: (className: string) => void
  onResetDailyPoints: () => void
  onSelectBlock: (index: number) => void
  onPrevBlock: () => void
  onNextBlock: () => void
  onToggleTimer: () => void
  onResetTimer: () => void
  onAdjustMinutes: (deltaMinutes: number) => void
  onChangeBellTime: (value: string) => void
  onToggleRevealMode: () => void
}

export const RightTimelineSidebar: React.FC<RightTimelineSidebarProps> = ({
  density,
  blocks,
  activeBlockIndex,
  remainingSeconds,
  isTimerRunning,
  now,
  bellTime,
  revealMode,
  classPointsRecords,
  activeClassPoints,
  pointsPulseId,
  onCycleDensity,
  onSelectClass,
  onAddClassPoint,
  onUpdatePointsGoal,
  onAddClassRecord,
  onResetDailyPoints,
  onSelectBlock,
  onPrevBlock,
  onNextBlock,
  onToggleTimer,
  onResetTimer,
  onAdjustMinutes,
  onChangeBellTime,
  onToggleRevealMode,
}) => {
  if (density === 'hidden') return null

  const activeBlock = blocks[activeBlockIndex]
  const totalBlockSeconds = Math.max(60, (activeBlock?.minutes ?? 5) * 60)
  const { text: timerText, isOvertime } = formatCountdown(remainingSeconds)

  const progressPercent = isOvertime
    ? 0
    : Math.max(0, Math.min(100, (remainingSeconds / totalBlockSeconds) * 100))

  // --- MINI MODE: Slim strip with ONLY timer + current block title ---
  if (density === 'mini') {
    return (
      <aside
        id="right-sidebar-mini"
        aria-label="סרגל זמן מצומצם"
        className="w-[158px] lg:w-[172px] shrink-0 flex flex-col justify-between border-l border-slate-800/80 bg-[#0c121b] p-3 overflow-hidden"
      >
        <div className="space-y-3">
          {/* Top collapse/cycle button */}
          <div className="flex items-center justify-between text-[10px] text-slate-500">
            <span className="font-mono-tabular">
              מקטע {activeBlockIndex + 1}/{blocks.length}
            </span>
            <button
              id="btn-cycle-sidebar-mini"
              type="button"
              onClick={onCycleDensity}
              title="הסתר סרגל ימני (R)"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <PanelRightClose className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Clickable Countdown Timer */}
          <button
            type="button"
            onClick={onToggleTimer}
            title="לחץ להפעלה/השהיה (Space)"
            className={`w-full rounded-xl border px-2 py-2.5 text-center transition-colors ${
              isOvertime
                ? 'border-rose-500/45 bg-rose-950/35'
                : isTimerRunning
                  ? 'border-sky-500/40 bg-slate-950/90'
                  : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
            }`}
          >
            <div
              id="active-countdown-display"
              dir="ltr"
              className={`font-mono-tabular text-2xl font-bold tracking-tight ${
                isOvertime
                  ? 'text-rose-400'
                  : remainingSeconds <= 60
                    ? 'text-amber-300'
                    : 'text-white'
              }`}
            >
              {timerText}
            </div>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-500 ${
                  isOvertime
                    ? 'bg-rose-500 w-full'
                    : remainingSeconds <= 60
                      ? 'bg-amber-400'
                      : 'bg-sky-400'
                }`}
                style={{ width: `${isOvertime ? 100 : progressPercent}%` }}
              />
            </div>
          </button>

          {/* Current Block Title Only */}
          {activeBlock && (
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/55 p-2.5">
              <div className="text-[10px] font-bold text-sky-300 mb-1">{activeBlock.tag}</div>
              <div className="text-xs font-semibold leading-snug text-slate-100">
                <MathText text={activeBlock.title} />
              </div>
            </div>
          )}
        </div>

        {/* Minimal block dots */}
        <div className="flex flex-wrap items-center justify-center gap-1 pt-2">
          {blocks.map((b, i) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectBlock(i)}
              title={b.title}
              className={`h-1.5 rounded-full transition-all ${
                i === activeBlockIndex
                  ? 'w-5 bg-sky-400'
                  : i < activeBlockIndex
                    ? 'w-2 bg-emerald-400/60'
                    : 'w-2 bg-slate-700 hover:bg-slate-500'
              }`}
            />
          ))}
        </div>
      </aside>
    )
  }

  // --- FULL MODE ---
  const futureBlocksMinutes = blocks
    .slice(activeBlockIndex + 1)
    .reduce((acc, b) => acc + b.minutes, 0)

  const schedule = computeScheduleStatus(now, remainingSeconds, futureBlocksMinutes, bellTime)

  const visibleBlocks =
    revealMode === 'now-next'
      ? blocks
          .map((block, index) => ({ block, index }))
          .filter(({ index }) => index === activeBlockIndex || index === activeBlockIndex + 1)
      : blocks.map((block, index) => ({ block, index }))

  const remainingHiddenCount =
    revealMode === 'now-next' ? Math.max(0, blocks.length - (activeBlockIndex + 2)) : 0

  return (
    <aside
      id="right-timeline-sidebar"
      aria-label="ציר זמן ומצפן שיעור"
      className="w-[264px] lg:w-[288px] shrink-0 flex flex-col border-l border-slate-800/90 bg-[#0d131d] overflow-hidden"
    >
      {/* 1. Active Block Countdown Timer */}
      <section className="shrink-0 p-3 border-b border-slate-800/80">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
            <Clock className="h-3.5 w-3.5 text-sky-400" />
            טיימר מקטע נוכחי
          </span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono-tabular text-[11px] text-slate-400">
              {activeBlock?.minutes ?? 0} דק׳
            </span>
            <button
              id="btn-cycle-sidebar-full"
              type="button"
              onClick={onCycleDensity}
              title="צמצם סרגל ימני (R)"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <PanelRightClose className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Big Countdown */}
        <div
          className={`rounded-xl border px-3 py-2 text-center transition-colors ${
            isOvertime
              ? 'border-rose-500/50 bg-rose-950/35'
              : isTimerRunning
                ? 'border-sky-500/40 bg-slate-950/90'
                : 'border-slate-800 bg-slate-950/75'
          }`}
        >
          <div
            id="active-countdown-display"
            dir="ltr"
            className={`font-mono-tabular text-3xl lg:text-4xl font-bold tracking-tight ${
              isOvertime
                ? 'text-rose-400'
                : remainingSeconds <= 60
                  ? 'text-amber-300'
                  : 'text-white'
            }`}
          >
            {timerText}
          </div>

          <div className="mt-0.5 text-[11px] font-medium text-slate-400">
            {isOvertime ? 'חריגה מזמן המקטע' : isTimerRunning ? 'רץ כעת' : 'מושהה — Space להפעלה'}
          </div>

          {/* Progress Bar */}
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full transition-all duration-500 ${
                isOvertime
                  ? 'bg-rose-500 w-full'
                  : remainingSeconds <= 60
                    ? 'bg-amber-400'
                    : 'bg-sky-400'
              }`}
              style={{ width: `${isOvertime ? 100 : progressPercent}%` }}
            />
          </div>
        </div>

        {/* Timer Controls */}
        <div className="mt-2 grid grid-cols-5 gap-1">
          <button
            id="btn-timer-toggle"
            type="button"
            onClick={onToggleTimer}
            title="הפעל/השהה טיימר (Space)"
            className={`col-span-2 inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition-colors ${
              isTimerRunning
                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
            }`}
          >
            {isTimerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isTimerRunning ? 'השהה' : 'הפעל'}
          </button>

          <button
            id="btn-timer-minus"
            type="button"
            onClick={() => onAdjustMinutes(-1)}
            title="הפחת דקה (-)"
            className="inline-flex items-center justify-center gap-0.5 rounded-lg border border-slate-700 bg-slate-900 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <Minus className="h-3 w-3" />
            <span>1</span>
          </button>

          <button
            id="btn-timer-plus"
            type="button"
            onClick={() => onAdjustMinutes(1)}
            title="הוסף דקה (+)"
            className="inline-flex items-center justify-center gap-0.5 rounded-lg border border-slate-700 bg-slate-900 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <Plus className="h-3 w-3" />
            <span>1</span>
          </button>

          <button
            id="btn-timer-reset"
            type="button"
            onClick={onResetTimer}
            title="אפס זמן מקטע"
            className="inline-flex items-center justify-center rounded-lg border border-slate-800 bg-slate-900 py-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* 2. Target Bell Time & Compass */}
      <section className="shrink-0 px-3.5 py-2.5 border-b border-slate-800/80 bg-slate-950/35">
        <div className="flex items-center justify-between mb-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-200">
            <Compass className="h-3.5 w-3.5 text-emerald-400" />
            מצפן צלצול
          </span>
          <span dir="ltr" className="font-mono-tabular text-xs text-slate-400">
            {formatClockHHMM(now)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-xs">
          <label className="flex flex-col gap-0.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2 py-1">
            <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
              <Bell className="h-3 w-3 text-amber-400" />
              שעת צלצול
            </span>
            <input
              id="input-bell-time"
              type="time"
              dir="ltr"
              value={bellTime}
              onChange={(e) => onChangeBellTime(e.target.value)}
              className="bg-transparent font-mono-tabular text-xs font-bold text-white focus:outline-none"
            />
          </label>

          <div className="flex flex-col justify-between rounded-lg border border-slate-800 bg-slate-900/50 px-2 py-1">
            <span className="text-[10px] text-slate-400">סיום משוער</span>
            <span dir="ltr" className="font-mono-tabular text-xs font-bold text-slate-100">
              {schedule.projectedEndLabel}
            </span>
          </div>
        </div>

        {/* Schedule Status Pill */}
        <div
          id="bell-schedule-status"
          className={`mt-1.5 flex items-center justify-between rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
            schedule.state === 'overtime'
              ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
              : schedule.state === 'ahead' || schedule.state === 'on-time'
                ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300'
                : 'border-slate-700 bg-slate-900 text-slate-400'
          }`}
        >
          <span>{schedule.label}</span>
          <span className="text-[10px] font-medium opacity-80">
            {schedule.state === 'overtime' ? 'צמצמו קצב' : 'במסגרת הזמן'}
          </span>
        </div>
      </section>

      {/* 3. Positive Class Points / Energy Meter (KeyP / Shift+KeyP) */}
      <ClassPointsWidget
        records={classPointsRecords}
        activeRecord={activeClassPoints}
        positivePulseId={pointsPulseId}
        onSelectClass={onSelectClass}
        onAddPoint={onAddClassPoint}
        onUpdateGoal={onUpdatePointsGoal}
        onAddClass={onAddClassRecord}
        onResetDaily={onResetDailyPoints}
      />

      {/* 4. Lesson Blocks List + Reveal Mode Toggle */}
      <section className="flex-1 min-h-0 flex flex-col">
        <div className="shrink-0 flex items-center justify-between gap-2 px-3.5 pt-2.5 pb-1.5">
          <span className="text-xs font-bold text-slate-300">מהלך השיעור</span>

          <button
            id="btn-toggle-timeline-mode"
            type="button"
            onClick={onToggleRevealMode}
            title="החלף תצוגת ציר זמן: הכל / עכשיו + הבא (T)"
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
              revealMode === 'now-next'
                ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
            }`}
          >
            {revealMode === 'now-next' ? (
              <>
                <Eye className="h-3 w-3" />
                <span>עכשיו + הבא</span>
              </>
            ) : (
              <>
                <ListOrdered className="h-3 w-3" />
                <span>כל המקטעים</span>
              </>
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto classroom-scroll px-3 pb-2.5 space-y-1.5">
          {visibleBlocks.map(({ block, index }) => {
            const isActive = index === activeBlockIndex
            const isDone = index < activeBlockIndex
            const isNext = index === activeBlockIndex + 1

            return (
              <button
                key={block.id}
                type="button"
                onClick={() => onSelectBlock(index)}
                className={`w-full text-right rounded-xl border px-3 py-2 transition-all ${
                  isActive
                    ? 'border-sky-400/60 bg-sky-500/15 text-white shadow-sm'
                    : isDone
                      ? 'border-slate-800/70 bg-slate-900/40 text-slate-400 hover:bg-slate-800/50'
                      : 'border-slate-800 bg-slate-900/75 text-slate-200 hover:border-slate-600'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <span className="mt-0.5 shrink-0">
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <span
                          className={`inline-flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-bold font-mono-tabular ${
                            isActive
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {index + 1}
                        </span>
                      )}
                    </span>
                    <div className="min-w-0">
                      {revealMode === 'now-next' && (
                        <div
                          className={`text-[10px] font-bold mb-0.5 ${
                            isActive ? 'text-sky-300' : isNext ? 'text-amber-300' : 'text-slate-400'
                          }`}
                        >
                          {isActive ? 'עכשיו' : 'הבא בתור'}
                        </div>
                      )}
                      <div
                        className={`text-xs font-semibold leading-snug ${
                          isDone ? 'line-through decoration-slate-600' : ''
                        }`}
                      >
                        <MathText text={block.title} />
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-md bg-slate-950/80 border border-slate-800 px-1.5 py-0.5 text-[11px] font-mono-tabular text-slate-300">
                    {block.minutes}׳
                  </span>
                </div>
              </button>
            )
          })}

          {remainingHiddenCount > 0 && (
            <div className="rounded-lg border border-dashed border-slate-800 py-2 text-center text-[11px] text-slate-500">
              + עוד {remainingHiddenCount} מקטעים מוסתרים (לחצו T להצגת הכל)
            </div>
          )}
        </div>

        {/* Prev / Next Footer */}
        <div className="shrink-0 grid grid-cols-2 gap-1.5 border-t border-slate-800/80 p-2 bg-slate-950/50">
          <button
            id="btn-prev-block"
            type="button"
            onClick={onPrevBlock}
            disabled={activeBlockIndex === 0}
            title="מקטע קודם (PageUp)"
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-800 bg-slate-900 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-35 transition-colors"
          >
            <ChevronUp className="h-3.5 w-3.5" />
            קודם
          </button>
          <button
            id="btn-next-block"
            type="button"
            onClick={onNextBlock}
            disabled={activeBlockIndex >= blocks.length - 1}
            title="מקטע הבא (PageDown)"
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-800 bg-slate-900 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-35 transition-colors"
          >
            הבא
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    </aside>
  )
}
