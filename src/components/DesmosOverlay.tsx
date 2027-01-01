import { ExternalLink, LineChart, Minimize2, RotateCw } from 'lucide-react'
import React, { useState } from 'react'

interface DesmosOverlayProps {
  isOpen: boolean
  hasEverOpened: boolean
  url: string
  onChangeUrl: (url: string) => void
  onClose: () => void
}

export const DesmosOverlay: React.FC<DesmosOverlayProps> = ({
  isOpen,
  hasEverOpened,
  url,
  onChangeUrl,
  onClose,
}) => {
  const [reloadNonce, setReloadNonce] = useState(0)
  const [draftUrl, setDraftUrl] = useState(url)
  const [prevPropUrl, setPrevPropUrl] = useState(url)

  // Keep local draft synced if teacher switches to a lesson with a different custom desmosUrl
  if (url !== prevPropUrl) {
    setPrevPropUrl(url)
    setDraftUrl(url)
  }

  // Lazy-mount once on first open, then NEVER unmount — hide strictly via CSS display:none so graphs persist!
  if (!hasEverOpened) return null

  const safeUrl = url.trim() || 'https://www.desmos.com/calculator'

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = draftUrl.trim()
    if (!trimmed) return
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    onChangeUrl(normalized)
  }

  return (
    <div
      id="desmos-overlay"
      role="dialog"
      aria-label="מחשבון גרפי Desmos"
      aria-hidden={!isOpen}
      style={{ display: isOpen ? 'flex' : 'none' }}
      className="absolute inset-0 z-40 flex-col bg-[#0a0f17]"
    >
      {/* Overlay Header */}
      <div
        dir="rtl"
        className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0d131d] px-4 py-2"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
            <LineChart className="h-4 w-4" />
          </div>
          <span className="text-xs font-extrabold text-white">Desmos · מחשבון גרפי</span>
          <span className="hidden md:inline rounded-md bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
            הגרפים נשמרים אוטומטית בעת מזעור
          </span>
        </div>

        {/* Custom Desmos URL loader */}
        <form onSubmit={handleApplyUrl} className="hidden lg:flex items-center gap-1.5 flex-1 max-w-md mx-2">
          <input
            id="input-desmos-url"
            type="url"
            dir="ltr"
            value={draftUrl}
            onChange={(e) => setDraftUrl(e.target.value)}
            placeholder="https://www.desmos.com/calculator"
            className="w-full rounded-lg border border-slate-700/80 bg-slate-950 px-2.5 py-1 text-xs text-slate-200 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
          >
            טען
          </button>
        </form>

        <div className="flex items-center gap-1.5">
          <button
            id="btn-desmos-reload"
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            title="טען מחדש את Desmos (יאפס את הגרף הנוכחי)"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">אפס גרף</span>
          </button>

          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="פתח Desmos בלשונית נפרדת"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <button
            id="btn-desmos-minimize"
            type="button"
            onClick={onClose}
            title="מזער ושמור את הגרפים ברקע (D או Esc)"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-1 text-xs font-extrabold text-slate-950 hover:bg-emerald-300 transition-colors"
          >
            <Minimize2 className="h-3.5 w-3.5" />
            <span>מזער (D)</span>
          </button>
        </div>
      </div>

      {/* Persistent Iframe — hidden with CSS when closed, never unmounted */}
      <div className="relative flex-1 min-h-0 bg-white">
        <iframe
          key={`${safeUrl}::${reloadNonce}`}
          id="desmos-iframe"
          src={safeUrl}
          title="Desmos Graphing Calculator"
          className="h-full w-full border-0"
          allow="fullscreen"
        />
      </div>
    </div>
  )
}
