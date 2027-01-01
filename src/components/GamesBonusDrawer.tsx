import {
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  FolderOpen,
  Gamepad2,
  Lightbulb,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react'
import React, { useEffect, useState } from 'react'
import type { BonusRiddle, LocalGameConfig } from '../types/classroom'
import { formatCountdown } from '../utils/time'
import { MathContent } from './MathContent'

interface GamesBonusDrawerProps {
  isOpen: boolean
  blockBonus?: BonusRiddle
  lessonBonus?: BonusRiddle
  localGames: LocalGameConfig[]
  onAddLocalGame: (game: LocalGameConfig) => void
  onDeleteLocalGame: (id: string) => void
  onAwardClassPoint: () => void
  onClose: () => void
}

type DrawerTab = 'target' | 'bonus' | 'local'

interface TargetPuzzle {
  numbers: number[]
  target: number
  sampleSolution: string
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/**
 * Generates 4 or 5 classroom-friendly numbers and a guaranteed-solvable Target Number
 * using basic arithmetic (+, -, ×, exact ÷) along with a sample solution.
 */
function generateTargetPuzzle(count: 4 | 5): TargetPuzzle {
  const bigPool = [12, 15, 20, 25, 30]
  const smallCount = count - 1

  for (let attempt = 0; attempt < 40; attempt++) {
    const nums: number[] = [bigPool[randInt(0, bigPool.length - 1)]]
    for (let i = 0; i < smallCount; i++) {
      nums.push(randInt(2, 10))
    }

    // Simulate combining 3 or 4 of the numbers to construct a guaranteed reachable target
    type Node = { val: number; expr: string }
    let pool: Node[] = shuffle(nums).map((n) => ({ val: n, expr: String(n) }))
    const steps = count === 4 ? 3 : randInt(3, 4)

    let valid = true
    for (let s = 0; s < steps && pool.length >= 2; s++) {
      const a = pool.pop()!
      const b = pool.pop()!
      const candidates: Node[] = []

      candidates.push({ val: a.val + b.val, expr: `(${a.expr} + ${b.expr})` })
      if (a.val > b.val) {
        candidates.push({ val: a.val - b.val, expr: `(${a.expr} - ${b.expr})` })
      } else if (b.val > a.val) {
        candidates.push({ val: b.val - a.val, expr: `(${b.expr} - ${a.expr})` })
      }
      if (a.val * b.val <= 180 && a.val > 1 && b.val > 1) {
        candidates.push({ val: a.val * b.val, expr: `(${a.expr} × ${b.expr})` })
      }
      if (b.val > 1 && a.val % b.val === 0) {
        candidates.push({ val: a.val / b.val, expr: `(${a.expr} ÷ ${b.expr})` })
      } else if (a.val > 1 && b.val % a.val === 0) {
        candidates.push({ val: b.val / a.val, expr: `(${b.expr} ÷ ${a.expr})` })
      }

      if (candidates.length === 0) {
        valid = false
        break
      }
      const chosen = candidates[randInt(0, candidates.length - 1)]
      pool.push(chosen)
      pool = shuffle(pool)
    }

    if (!valid) continue

    const best = pool.find((n) => n.val >= 20 && n.val <= 140 && !nums.includes(n.val))
    if (best) {
      const cleanExpr = best.expr.startsWith('(') && best.expr.endsWith(')')
        ? best.expr.slice(1, -1)
        : best.expr
      return {
        numbers: shuffle(nums),
        target: best.val,
        sampleSolution: `${cleanExpr} = ${best.val}`,
      }
    }
  }

  // Deterministic fallback
  return {
    numbers: count === 4 ? [25, 6, 4, 3] : [25, 8, 6, 4, 2],
    target: 78,
    sampleSolution: '(25 × 3) + (6 - 3) = 78',
  }
}

export const GamesBonusDrawer: React.FC<GamesBonusDrawerProps> = ({
  isOpen,
  blockBonus,
  lessonBonus,
  localGames,
  onAddLocalGame,
  onDeleteLocalGame,
  onAwardClassPoint,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<DrawerTab>('target')

  // Built-in "Target Number" (משחק המטרה) state
  const [numCount, setNumCount] = useState<4 | 5>(5)
  const [puzzle, setPuzzle] = useState<TargetPuzzle>(() => generateTargetPuzzle(5))
  const [showSampleSolution, setShowSampleSolution] = useState(false)
  const [miniSeconds, setMiniSeconds] = useState(120)
  const [isMiniRunning, setIsMiniRunning] = useState(false)

  // Bonus riddle reveal state
  const [showHint, setShowHint] = useState(false)
  const [showAnswer, setShowAnswer] = useState(false)

  // Local HTML games iframe state
  const [activeLocalGame, setActiveLocalGame] = useState<LocalGameConfig | null>(null)
  const [gameReloadKey, setGameReloadKey] = useState(0)
  const [newGameTitle, setNewGameTitle] = useState('')
  const [newGameFile, setNewGameFile] = useState('')
  const [newGameDesc, setNewGameDesc] = useState('')

  // Independent 2-minute mini countdown for Target Number
  useEffect(() => {
    if (!isMiniRunning || !isOpen) return
    const id = window.setInterval(() => {
      setMiniSeconds((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(id)
  }, [isMiniRunning, isOpen])

  if (!isOpen) return null

  const activeRiddle = blockBonus ?? lessonBonus ?? null
  const riddleSourceLabel = blockBonus ? 'חידת המקטע הנוכחי' : 'חידת בונוס של השיעור'

  const handleNewTargetRound = (nextCount: 4 | 5 = numCount) => {
    setNumCount(nextCount)
    setPuzzle(generateTargetPuzzle(nextCount))
    setShowSampleSolution(false)
    setMiniSeconds(120)
    setIsMiniRunning(false)
  }

  const handleRegisterLocalGame = (e: React.FormEvent) => {
    e.preventDefault()
    const title = newGameTitle.trim()
    const rawFile = newGameFile.trim()
    if (!title || !rawFile) return
    const normalizedPath = rawFile.startsWith('/')
      ? rawFile
      : rawFile.startsWith('games/')
        ? `/${rawFile}`
        : `/games/${rawFile}`

    onAddLocalGame({
      id: `game-${Date.now()}`,
      title,
      description: newGameDesc.trim() || `משחק מקומי מתוך ${normalizedPath}`,
      path: normalizedPath,
    })
    setNewGameTitle('')
    setNewGameFile('')
    setNewGameDesc('')
  }

  const miniTimer = formatCountdown(miniSeconds)

  return (
    <div
      id="games-bonus-drawer"
      role="dialog"
      aria-label="מגירת משחקים ובונוסים"
      dir="rtl"
      className="absolute inset-0 z-40 flex flex-col bg-[#0a0f17]/98 backdrop-blur-sm"
    >
      {/* Header & Tabs */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0d131d] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300">
            <Gamepad2 className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-white leading-tight">משחקים וחידות בונוס</h2>
            <p className="text-[11px] text-slate-400">פעילויות קצרות להפוגה, אתגר או סיום שיעור</p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center rounded-xl border border-slate-800 bg-slate-950 p-1 text-xs">
          <button
            id="tab-target-game"
            type="button"
            onClick={() => setActiveTab('target')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition-colors ${
              activeTab === 'target'
                ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            <Target className="h-3.5 w-3.5" />
            <span>משחק המטרה</span>
          </button>

          <button
            id="tab-bonus-riddle"
            type="button"
            onClick={() => {
              setActiveTab('bonus')
              setShowHint(false)
              setShowAnswer(false)
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition-colors ${
              activeTab === 'bonus'
                ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            <span>חידת בונוס</span>
            {activeRiddle && (
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
            )}
          </button>

          <button
            id="tab-local-games"
            type="button"
            onClick={() => setActiveTab('local')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition-colors ${
              activeTab === 'local'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>משחקים מקומיים ({localGames.length})</span>
          </button>
        </div>

        <button
          id="btn-close-games-drawer"
          type="button"
          onClick={onClose}
          title="סגור (G או Esc)"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-800 transition-colors"
        >
          <X className="h-3.5 w-3.5" />
          <span>סגור (G)</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 min-h-0 overflow-y-auto classroom-scroll">
        {/* TAB 1: Built-in 2-min Target Number Game (משחק המטרה) */}
        {activeTab === 'target' && (
          <div id="target-number-game" className="mx-auto flex max-w-3xl flex-col items-center px-6 py-6 text-center">
            {/* Controls Bar */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
              <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => handleNewTargetRound(4)}
                  className={`rounded-lg px-3 py-1 font-bold transition-colors ${
                    numCount === 4 ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  4 מספרים
                </button>
                <button
                  type="button"
                  onClick={() => handleNewTargetRound(5)}
                  className={`rounded-lg px-3 py-1 font-bold transition-colors ${
                    numCount === 5 ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  5 מספרים
                </button>
              </div>

              <button
                id="btn-target-new-round"
                type="button"
                onClick={() => handleNewTargetRound(numCount)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>סיבוב חדש</span>
              </button>

              {/* Built-in 2-minute countdown */}
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1 text-xs">
                <Clock className="h-3.5 w-3.5 text-sky-400" />
                <span
                  dir="ltr"
                  className={`font-mono-tabular font-bold text-sm ${
                    miniSeconds === 0 ? 'text-amber-300' : 'text-white'
                  }`}
                >
                  {miniTimer.text}
                </span>
                <button
                  type="button"
                  onClick={() => setIsMiniRunning((r) => !r)}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-800 text-sky-300 hover:bg-slate-700"
                  title={isMiniRunning ? 'השהה שעון 2 דקות' : 'הפעל שעון 2 דקות'}
                >
                  {isMiniRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMiniSeconds(120)
                    setIsMiniRunning(false)
                  }}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-800 text-slate-400 hover:text-white"
                  title="אפס ל-02:00"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              </div>
            </div>

            <p className="text-sm font-medium text-slate-300 mb-3">
              הגיעו למספר המטרה באמצעות פעולות חשבון בסיסיות (<span dir="ltr">+ , − , × , ÷</span>) — כל מספר עד פעם אחת:
            </p>

            {/* Target Number Display */}
            <div className="rounded-3xl border border-amber-400/45 bg-amber-400/10 px-12 py-5 shadow-lg">
              <div className="text-xs font-bold text-amber-300 mb-1">מספר המטרה</div>
              <div
                id="target-number-value"
                dir="ltr"
                className="font-mono-tabular text-6xl font-black tracking-tight text-white"
              >
                {puzzle.target}
              </div>
            </div>

            {/* Given Number Tiles */}
            <div id="target-number-tiles" dir="ltr" className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {puzzle.numbers.map((num, idx) => (
                <div
                  key={`${num}-${idx}`}
                  className="flex h-20 w-20 sm:h-22 sm:w-22 items-center justify-center rounded-2xl border border-slate-700 bg-slate-900 font-mono-tabular text-3xl sm:text-4xl font-extrabold text-sky-300 shadow-md"
                >
                  {num}
                </div>
              ))}
            </div>

            {/* Optional Solution Reveal & Class Point Award */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                id="btn-target-reveal-solution"
                type="button"
                onClick={() => setShowSampleSolution((s) => !s)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800 transition-colors"
              >
                {showSampleSolution ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                <span>{showSampleSolution ? 'הסתר פתרון לדוגמה' : 'הצג פתרון לדוגמה'}</span>
              </button>

              <button
                type="button"
                onClick={onAwardClassPoint}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 transition-colors"
              >
                <Sparkles className="h-4 w-4" />
                <span>פתרו! +1 נקודה לכיתה (P)</span>
              </button>
            </div>

            {showSampleSolution && (
              <div
                id="target-sample-solution"
                dir="ltr"
                className="mt-4 rounded-xl border border-emerald-500/35 bg-emerald-950/30 px-6 py-3 font-mono-tabular text-xl font-bold text-emerald-200"
              >
                {puzzle.sampleSolution}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Lesson / Block Bonus Riddle */}
        {activeTab === 'bonus' && (
          <div id="bonus-riddle-panel" className="mx-auto max-w-3xl px-6 py-8">
            {activeRiddle ? (
              <div className="rounded-2xl border border-sky-400/30 bg-slate-900/75 p-6 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 border border-sky-400/35 px-3 py-1 text-xs font-bold text-sky-200">
                    <Lightbulb className="h-3.5 w-3.5" />
                    {riddleSourceLabel}
                  </span>

                  <button
                    type="button"
                    onClick={onAwardClassPoint}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>+1 לכיתה</span>
                  </button>
                </div>

                <div className="text-xl leading-relaxed text-white">
                  <MathContent content={activeRiddle.question} />
                </div>

                {/* Hint & Answer Reveal Buttons */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  {activeRiddle.hint && (
                    <button
                      id="btn-riddle-hint"
                      type="button"
                      onClick={() => setShowHint((h) => !h)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-4 py-2 text-xs font-bold text-amber-200 hover:bg-amber-400/20 transition-colors"
                    >
                      <Lightbulb className="h-4 w-4" />
                      <span>{showHint ? 'הסתר רמז' : 'הצג רמז'}</span>
                    </button>
                  )}

                  <button
                    id="btn-riddle-reveal-answer"
                    type="button"
                    onClick={() => setShowAnswer((a) => !a)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-sky-400 transition-colors"
                  >
                    {showAnswer ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    <span>{showAnswer ? 'הסתר תשובה' : 'חשוף תשובה'}</span>
                  </button>
                </div>

                {showHint && activeRiddle.hint && (
                  <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-base text-amber-100">
                    <div className="text-xs font-bold text-amber-300 mb-1">רמז:</div>
                    <MathContent content={activeRiddle.hint} />
                  </div>
                )}

                {showAnswer && (
                  <div
                    id="bonus-riddle-answer"
                    className="rounded-xl border border-emerald-400/40 bg-emerald-500/12 px-5 py-4 text-lg text-emerald-100"
                  >
                    <div className="text-xs font-bold text-emerald-300 mb-1">פתרון:</div>
                    <MathContent content={activeRiddle.answer} />
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-700 p-10 text-center text-slate-400 space-y-2">
                <Lightbulb className="h-8 w-8 mx-auto text-slate-500" />
                <div className="text-sm font-bold text-slate-200">
                  אין חידת בונוס מוגדרת לשיעור או למקטע זה
                </div>
                <p className="text-xs">
                  ניתן להוסיף חידת בונוס (שאלה + תשובה נסתרת) דרך כפתור &quot;עריכה&quot; בסרגל העליון.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Local HTML Games in public/games/ */}
        {activeTab === 'local' && (
          <div id="local-games-panel" className="h-full flex flex-col">
            {activeLocalGame ? (
              <div className="flex flex-1 min-h-0 flex-col">
                <div className="shrink-0 flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/80 px-4 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      id="btn-back-local-games"
                      type="button"
                      onClick={() => setActiveLocalGame(null)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-bold text-slate-200 hover:bg-slate-800"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                      <span>חזרה לרשימה</span>
                    </button>
                    <span className="font-bold text-emerald-300">{activeLocalGame.title}</span>
                    <code dir="ltr" className="text-[11px] text-slate-400">
                      {activeLocalGame.path}
                    </code>
                  </div>

                  <button
                    type="button"
                    onClick={() => setGameReloadKey((k) => k + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-semibold text-slate-300 hover:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>טען מחדש</span>
                  </button>
                </div>

                <iframe
                  key={`${activeLocalGame.id}-${gameReloadKey}`}
                  id="local-game-iframe"
                  src={activeLocalGame.path}
                  title={activeLocalGame.title}
                  className="flex-1 w-full border-0 bg-[#0a0f17]"
                />
              </div>
            ) : (
              <div className="mx-auto w-full max-w-4xl px-6 py-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {localGames.map((game) => (
                    <div
                      key={game.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-4 hover:border-emerald-400/50 transition-colors"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-extrabold text-white">{game.title}</h3>
                          <div className="flex items-center gap-1 shrink-0">
                            {game.durationLabel && (
                              <span className="rounded-md bg-slate-950 border border-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                                {game.durationLabel}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteLocalGame(game.id)}
                              title="הסר מרשימת המשחקים"
                              className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                          {game.description}
                        </p>
                        <div dir="ltr" className="mt-2 font-mono-tabular text-[11px] text-slate-500">
                          {game.path}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveLocalGame(game)}
                        className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 transition-colors"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>הפעל משחק</span>
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add local HTML game from public/games/ */}
                <form
                  onSubmit={handleRegisterLocalGame}
                  className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 space-y-3"
                >
                  <div className="text-xs font-bold text-slate-200">
                    רישום משחק HTML מקומי נוסף מתוך <code dir="ltr" className="text-emerald-300">public/games/</code>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={newGameTitle}
                      onChange={(e) => setNewGameTitle(e.target.value)}
                      placeholder="שם המשחק (למשל: חידון שברים)"
                      className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={newGameFile}
                      onChange={(e) => setNewGameFile(e.target.value)}
                      placeholder="fractions.html"
                      className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newGameDesc}
                      onChange={(e) => setNewGameDesc(e.target.value)}
                      placeholder="תיאור קצר (אופציונלי)"
                      className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400">
                      הניחו את קובץ ה-HTML בתיקיית <code dir="ltr">public/games/</code> והוא ייטען ישירות בתוך iframe מקומי.
                    </span>
                    <button
                      type="submit"
                      disabled={!newGameTitle.trim() || !newGameFile.trim()}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-emerald-300 hover:bg-slate-700 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>הוסף לרשימה</span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
