import { Eye, Lock } from 'lucide-react'
import React from 'react'
import type { LessonBlock } from '../types/classroom'
import { MathContent, MathText } from './MathContent'

interface TeacherHudOverlayProps {
  isVisible: boolean
  activeBlock: LessonBlock
  nextBlock?: LessonBlock
}

/**
 * Subtle translucent Teacher-only HUD displayed ONLY while holding down `KeyH`
 * and immediately removed on `keyup` / window blur.
 */
export const TeacherHudOverlay: React.FC<TeacherHudOverlayProps> = ({
  isVisible,
  activeBlock,
  nextBlock,
}) => {
  if (!isVisible) return null

  return (
    <div
      id="teacher-hud-overlay"
      role="status"
      aria-live="polite"
      dir="rtl"
      className="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[min(640px,88vw)] rounded-2xl border border-amber-400/40 bg-slate-950/88 px-5 py-4 shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2 mb-2.5">
        <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
          <Lock className="h-3.5 w-3.5" />
          <span>הערת מורה פרטית (Teacher HUD)</span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-900/90 border border-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-400">
          <Eye className="h-3 w-3 text-amber-300" />
          שחררו H להסתרה מיידית
        </span>
      </div>

      <div className="text-xs font-bold text-slate-400 mb-1.5">
        מקטע נוכחי: <span className="text-slate-200"><MathText text={activeBlock.title} /></span>
      </div>

      {activeBlock.teacherNote ? (
        <div id="teacher-hud-note" className="text-sm leading-relaxed text-amber-50">
          <MathContent content={activeBlock.teacherNote} compact />
        </div>
      ) : (
        <p id="teacher-hud-empty" className="text-xs text-slate-400 italic">
          אין הערת מורה מוגדרת למקטע זה (ניתן להוסיף בעריכת השיעור או בייבוא JSON).
        </p>
      )}

      {nextBlock && (
        <div className="mt-3 pt-2 border-t border-slate-800/70 flex items-center justify-between text-[11px] text-slate-400">
          <span>
            הבא בתור: <strong className="text-slate-200"><MathText text={nextBlock.title} /></strong>
          </span>
          <span className="font-mono-tabular">{nextBlock.minutes} דק׳</span>
        </div>
      )}
    </div>
  )
}
