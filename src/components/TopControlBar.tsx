import {
  AArrowDown,
  AArrowUp,
  BookmarkCheck,
  Columns2,
  EyeOff,
  FolderCog,
  Gamepad2,
  Keyboard,
  LineChart,
  Maximize2,
  Minimize2,
  Monitor,
  PanelLeft,
  PanelRight,
  Pen,
  Pencil,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import type {
  CalibrationPreset,
  DisplayMode,
  Lesson,
  RightSidebarDensity,
} from '../types/classroom'

interface TopControlBarProps {
  lessons: Lesson[]
  activeLesson: Lesson
  displayMode: DisplayMode
  isZenMode: boolean
  rightSidebarDensity: RightSidebarDensity
  isAnchorOpen: boolean
  isCalibrating: boolean
  isDesmosOpen: boolean
  hasDesmosLoaded: boolean
  isGamesOpen: boolean
  isDrawingActive: boolean
  isFullscreen: boolean
  textScale: number
  activePreset: CalibrationPreset | null
  presets: CalibrationPreset[]
  onSelectLesson: (lessonId: string) => void
  onChangeDisplayMode: (mode: DisplayMode) => void
  onToggleZenMode: () => void
  onCycleRightSidebar: () => void
  onToggleAnchor: () => void
  onToggleCalibration: () => void
  onToggleDesmos: () => void
  onToggleGames: () => void
  onToggleDrawing: () => void
  onOpenIntermediateResults: () => void
  onTriggerMediaUpload: () => void
  onSelectPreset: (preset: CalibrationPreset) => void
  onChangeTextScale: (delta: number) => void
  onOpenLessonSetup: () => void
  onOpenEditor: () => void
  onOpenShortcuts: () => void
  onToggleFullscreen: () => void
}

/**
 * Auto-hiding top command toolbar + single discreet floating `⚙️` corner button.
 * Takes 0px of vertical layout height when collapsed so the projected whiteboard stays distraction-free.
 */
export const TopControlBar: React.FC<TopControlBarProps> = ({
  lessons,
  activeLesson,
  displayMode,
  isZenMode,
  rightSidebarDensity,
  isAnchorOpen,
  isCalibrating,
  isDesmosOpen,
  hasDesmosLoaded,
  isGamesOpen,
  isDrawingActive,
  isFullscreen,
  textScale,
  activePreset,
  presets,
  onSelectLesson,
  onChangeDisplayMode,
  onToggleZenMode,
  onCycleRightSidebar,
  onToggleAnchor,
  onToggleCalibration,
  onToggleDesmos,
  onToggleGames,
  onToggleDrawing,
  onOpenIntermediateResults,
  onTriggerMediaUpload,
  onSelectPreset,
  onChangeTextScale,
  onOpenLessonSetup,
  onOpenEditor,
  onOpenShortcuts,
  onToggleFullscreen,
}) => {
  const [isHovered, setIsHovered] = useState(false)
  const [isPinned, setIsPinned] = useState(false)
  const [hasFocusInside, setHasFocusInside] = useState(false)
  const hideTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current)
    }
  }, [])

  // Completely hidden in Zen Mode (KeyZ)
  if (isZenMode) return null

  const isVisible = isHovered || isPinned || hasFocusInside

  const handleMouseEnter = () => {
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
    setIsHovered(true)
  }

  const handleMouseLeave = () => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current)
    hideTimerRef.current = window.setTimeout(() => {
      setIsHovered(false)
    }, 280)
  }

  const runAndClose = (fn: () => void) => () => {
    fn()
    setIsPinned(false)
    setIsHovered(false)
  }

  const sidebarLabel =
    rightSidebarDensity === 'full'
      ? 'מלא'
      : rightSidebarDensity === 'mini'
        ? 'מצומצם'
        : 'מוסתר'

  return (
    <>
      {/* Invisible Top-Edge Hover Sensor Strip (0px layout footprint) */}
      <div
        id="top-bar-hover-zone"
        onMouseEnter={handleMouseEnter}
        className="absolute top-0 left-0 right-0 h-4 z-30"
      />

      {/* Single Discreet Floating Menu Button (⚙️) in Top-Left Corner when bar is hidden */}
      {!isVisible && (
        <button
          id="btn-floating-menu"
          type="button"
          onClick={() => setIsPinned(true)}
          title="תפריט בקרה וכלים (או העבירו עכבר לקצה העליון)"
          className="absolute top-2.5 left-2.5 z-35 inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-800/80 bg-slate-950/70 text-slate-400 opacity-30 hover:opacity-100 hover:border-slate-600 hover:text-white hover:bg-slate-900 backdrop-blur-xs transition-all"
        >
          <Settings className="h-4 w-4" />
          {hasDesmosLoaded && !isDesmosOpen && (
            <span
              title="Desmos פעיל ברקע"
              className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400"
            />
          )}
        </button>
      )}

      {/* Sleek Auto-Hiding Floating Command Bar */}
      <header
        id="auto-hide-toolbar"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={() => setHasFocusInside(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setHasFocusInside(false)
          }
        }}
        className={`absolute top-0 left-0 right-0 z-35 border-b border-slate-700/80 bg-[#0d131d]/95 px-3 py-2 shadow-2xl backdrop-blur-md transition-all duration-200 ${
          isVisible
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Right group (RTL start): Lesson & Room Preset + Setup/Edit */}
          <div className="flex items-center gap-1.5 min-w-0">
            <select
              id="select-active-lesson"
              value={activeLesson.id}
              onChange={(e) => onSelectLesson(e.target.value)}
              aria-label="בחירת שיעור"
              className="max-w-[180px] xl:max-w-[230px] truncate rounded-lg border border-slate-700/80 bg-slate-900 px-2 py-1 text-xs font-semibold text-slate-100 focus:border-sky-400 focus:outline-none cursor-pointer"
            >
              {lessons.map((lesson) => (
                <option key={lesson.id} value={lesson.id}>
                  {lesson.title} ({lesson.grade})
                </option>
              ))}
            </select>

            {presets.length > 0 && (
              <select
                id="select-room-preset"
                value={activePreset?.id ?? ''}
                onChange={(e) => {
                  const found = presets.find((p) => p.id === e.target.value)
                  if (found) onSelectPreset(found)
                }}
                aria-label="בחירת פרופיל כיתה"
                className="hidden xl:block max-w-[130px] truncate rounded-lg border border-slate-800 bg-slate-950/90 px-2 py-1 text-[11px] font-medium text-amber-200/90 focus:border-yellow-400 focus:outline-none cursor-pointer"
              >
                {!activePreset && <option value="">כיול מותאם</option>}
                {presets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}

            <button
              id="btn-open-lesson-setup"
              type="button"
              onClick={runAndClose(onOpenLessonSetup)}
              title="תבניות שיעור, ייבוא JSON ופרומפט AI"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2 py-1 text-xs font-semibold text-sky-200 hover:bg-slate-800 transition-colors"
            >
              <FolderCog className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">תבניות / AI</span>
            </button>

            <button
              id="btn-open-editor"
              type="button"
              onClick={runAndClose(onOpenEditor)}
              title="עריכת שיעור נוכחי"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Center group: Display Modes + Engagement & Whiteboard Tools */}
          <div className="flex flex-wrap items-center gap-1.5">
            <nav
              aria-label="מצבי תצוגה"
              className="flex items-center rounded-lg bg-slate-950 p-0.5 border border-slate-800"
            >
              <button
                id="btn-mode-content"
                type="button"
                onClick={runAndClose(() => onChangeDisplayMode('content'))}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
                  displayMode === 'content' && !isDesmosOpen && !isGamesOpen
                    ? 'bg-sky-500/20 text-sky-200'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>תוכן</span>
              </button>

              <button
                id="btn-mode-split"
                type="button"
                onClick={runAndClose(() =>
                  onChangeDisplayMode(displayMode === 'split' ? 'content' : 'split'),
                )}
                title="פיצול לוח שחור לכתיבה (S)"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
                  displayMode === 'split'
                    ? 'bg-amber-400/20 text-amber-200'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span>פיצול</span>
                <kbd className="text-[10px] font-mono-tabular opacity-65">S</kbd>
              </button>

              <button
                id="btn-mode-blackout"
                type="button"
                onClick={runAndClose(() => onChangeDisplayMode('blackout'))}
                title="החשכת מסך מלאה (B)"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
              >
                <EyeOff className="h-3.5 w-3.5" />
                <span>החשכה</span>
                <kbd className="text-[10px] font-mono-tabular opacity-65">B</kbd>
              </button>

              <button
                id="btn-mode-zen"
                type="button"
                onClick={runAndClose(onToggleZenMode)}
                title="מצב זן מינימלי — תוכן וטיימר בלבד (Z)"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-400 hover:text-sky-200 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>זן</span>
                <kbd className="text-[10px] font-mono-tabular opacity-65">Z</kbd>
              </button>
            </nav>

            <button
              id="btn-toggle-desmos"
              type="button"
              onClick={runAndClose(onToggleDesmos)}
              title="Desmos מחשבון גרפי (D)"
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-bold transition-colors ${
                isDesmosOpen
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-800 bg-slate-900 text-emerald-300 hover:border-emerald-400/50'
              }`}
            >
              <LineChart className="h-3.5 w-3.5" />
              <span>Desmos</span>
              {hasDesmosLoaded && !isDesmosOpen && (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              )}
            </button>

            <button
              id="btn-toggle-games"
              type="button"
              onClick={runAndClose(onToggleGames)}
              title="משחקים וחידות בונוס (G)"
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-bold transition-colors ${
                isGamesOpen
                  ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                  : 'border-slate-800 bg-slate-900 text-amber-300 hover:border-amber-400/50'
              }`}
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>משחקים</span>
            </button>

            <button
              id="btn-toggle-drawing"
              type="button"
              onClick={runAndClose(onToggleDrawing)}
              title="שכבת ציור על המסך (W)"
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition-colors ${
                isDrawingActive
                  ? 'border-sky-400 bg-sky-400 text-slate-950'
                  : 'border-slate-800 bg-slate-900 text-slate-200 hover:border-slate-600'
              }`}
            >
              <Pen className="h-3.5 w-3.5" />
              <span>ציור</span>
            </button>

            <button
              id="btn-upload-media"
              type="button"
              onClick={runAndClose(onTriggerMediaUpload)}
              title="העלאת תמונה או PDF מקומי (אפשר גם Ctrl+V או גרירה)"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-xs font-medium text-slate-200 hover:border-slate-600"
            >
              <Upload className="h-3.5 w-3.5 text-sky-400" />
              <span className="hidden lg:inline">מדיה</span>
            </button>

            <button
              id="btn-toolbar-intermediate-results"
              type="button"
              onClick={runAndClose(onOpenIntermediateResults)}
              title="תוצאות ביניים (I)"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-xs font-medium text-emerald-300 hover:border-emerald-400/50"
            >
              <BookmarkCheck className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">תוצאות</span>
            </button>
          </div>

          {/* Left group (RTL end): Panels, Font scale, Calibration, Shortcuts, Fullscreen */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              id="btn-cycle-right-sidebar"
              type="button"
              onClick={onCycleRightSidebar}
              title={`סרגל ימני: ${sidebarLabel} — לחצו להחלפה (R)`}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition-colors ${
                rightSidebarDensity !== 'hidden'
                  ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              <PanelRight className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">{sidebarLabel}</span>
            </button>

            <button
              id="btn-toggle-anchor"
              type="button"
              onClick={onToggleAnchor}
              title="עוגן נוסחאות משמאל (A)"
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition-colors ${
                isAnchorOpen
                  ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              <PanelLeft className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">עוגן</span>
            </button>

            <div className="hidden md:flex items-center rounded-lg border border-slate-800 bg-slate-950 p-0.5">
              <button
                id="btn-font-decrease"
                type="button"
                onClick={() => onChangeTextScale(-0.1)}
                disabled={textScale <= 0.8}
                title="הקטן טקסט"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-35"
              >
                <AArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                id="btn-font-increase"
                type="button"
                onClick={() => onChangeTextScale(0.1)}
                disabled={textScale >= 1.5}
                title="הגדל טקסט"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-35"
              >
                <AArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              id="btn-toggle-calibration"
              type="button"
              onClick={runAndClose(onToggleCalibration)}
              title="כיול מקרן (אזור בטוח)"
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition-colors ${
                isCalibrating
                  ? 'border-yellow-400 bg-yellow-400 text-slate-950'
                  : 'border-slate-800 bg-slate-900 text-yellow-300 hover:border-yellow-400/50'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">כיול</span>
            </button>

            <button
              id="btn-open-shortcuts"
              type="button"
              onClick={runAndClose(onOpenShortcuts)}
              title="קיצורי מקלדת (?)"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <Keyboard className="h-3.5 w-3.5" />
            </button>

            <button
              id="btn-toggle-fullscreen"
              type="button"
              onClick={runAndClose(onToggleFullscreen)}
              title="מסך מלא (F)"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>

            {isPinned && (
              <button
                id="btn-close-floating-menu"
                type="button"
                onClick={() => {
                  setIsPinned(false)
                  setIsHovered(false)
                }}
                title="הסתר סרגל עליון"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>
    </>
  )
}
