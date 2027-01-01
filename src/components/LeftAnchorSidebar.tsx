import { Anchor, PanelLeftClose } from 'lucide-react'
import React from 'react'
import type { AnchorAccent, CognitiveAnchor } from '../types/classroom'
import { MathContent } from './MathContent'

interface LeftAnchorSidebarProps {
  anchors: CognitiveAnchor[]
  isOpen: boolean
  onClose: () => void
}

const ACCENT_BORDER: Record<AnchorAccent, string> = {
  sky: 'border-r-sky-400',
  amber: 'border-r-amber-400',
  emerald: 'border-r-emerald-400',
  slate: 'border-r-slate-400',
}

const ACCENT_TITLE: Record<AnchorAccent, string> = {
  sky: 'text-sky-300',
  amber: 'text-amber-300',
  emerald: 'text-emerald-300',
  slate: 'text-slate-300',
}

export const LeftAnchorSidebar: React.FC<LeftAnchorSidebarProps> = ({
  anchors,
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null

  return (
    <aside
      id="left-anchor-sidebar"
      aria-label="עוגן קוגניטיבי — נוסחאות וחוקי מפתח"
      className="w-[252px] lg:w-[288px] shrink-0 flex flex-col border-r border-slate-800/90 bg-[#0d131d] overflow-hidden"
    >
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between gap-2 border-b border-slate-800/80 px-3.5 py-3">
        <div className="flex items-center gap-2">
          <Anchor className="h-4 w-4 text-amber-300" />
          <h2 className="text-xs font-extrabold tracking-tight text-white">
            עוגן קוגניטיבי · נוסחאות
          </h2>
        </div>
        <button
          id="btn-collapse-anchor"
          type="button"
          onClick={onClose}
          title="הסתר עוגן (A)"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* Formula / Rule Cards */}
      <div className="flex-1 overflow-y-auto classroom-scroll p-3 space-y-2.5">
        {anchors.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500">
            אין נוסחאות מוגדרות לשיעור זה. ניתן להוסיף דרך כפתור העריכה.
          </div>
        ) : (
          anchors.map((anchor) => (
            <div
              key={anchor.id}
              className={`rounded-xl border border-slate-800/90 border-r-[3px] ${
                ACCENT_BORDER[anchor.accent]
              } bg-slate-900/70 px-3 py-2.5`}
            >
              <div className={`text-xs font-bold mb-1 ${ACCENT_TITLE[anchor.accent]}`}>
                {anchor.title}
              </div>
              <div className="text-[13px] text-slate-200">
                <MathContent content={anchor.content} compact />
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  )
}
