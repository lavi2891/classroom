import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CenterStage } from './components/CenterStage'
import { DesmosOverlay } from './components/DesmosOverlay'
import { GamesBonusDrawer } from './components/GamesBonusDrawer'
import { LeftAnchorSidebar } from './components/LeftAnchorSidebar'
import { LessonEditorModal } from './components/LessonEditorModal'
import { LessonSetupModal } from './components/LessonSetupModal'
import { RightTimelineSidebar } from './components/RightTimelineSidebar'
import { SafeAreaFrame } from './components/SafeAreaFrame'
import { ShortcutsModal } from './components/ShortcutsModal'
import { TeacherHudOverlay } from './components/TeacherHudOverlay'
import { TopControlBar } from './components/TopControlBar'
import {
  DEFAULT_CALIBRATION_PRESETS,
  DEFAULT_LESSONS,
  ZERO_MARGINS,
} from './data/defaultLessons'
import { DEFAULT_LESSON_TEMPLATES } from './data/lessonTemplates'
import { DEFAULT_LOCAL_GAMES } from './data/localGames'
import { isEditableTarget, useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import type {
  CalibrationPreset,
  ClassPointsRecord,
  DisplayMode,
  DrawingStroke,
  DrawingTool,
  IntermediateResult,
  Lesson,
  LessonTemplate,
  LocalGameConfig,
  MarginUnit,
  RightSidebarDensity,
  SafeAreaMargins,
  SplitBlackSide,
  StageMedia,
  TimelineRevealMode,
  UiDensityPreferences,
} from './types/classroom'
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from './utils/storage'
import { formatCountdown, getDefaultBellTime } from './utils/time'

const DEFAULT_UI_DENSITY: UiDensityPreferences = {
  isZenMode: false,
  rightSidebarDensity: 'full',
  isAnchorOpen: false,
}

function getTodayDateString(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function createDefaultClassPoints(): ClassPointsRecord[] {
  const today = getTodayDateString()
  return [
    { className: 'כיתה ח׳1', dailyPoints: 0, dailyDate: today, rewardGoal: 10, cumulativePoints: 0 },
    { className: 'כיתה ח׳2', dailyPoints: 0, dailyDate: today, rewardGoal: 10, cumulativePoints: 0 },
    { className: 'כיתה ח׳3', dailyPoints: 0, dailyDate: today, rewardGoal: 10, cumulativePoints: 0 },
  ]
}

function normalizeClassPointsForToday(records: ClassPointsRecord[]): ClassPointsRecord[] {
  const today = getTodayDateString()
  if (records.length === 0) return createDefaultClassPoints()
  return records.map((rec) =>
    rec.dailyDate === today
      ? rec
      : { ...rec, dailyPoints: 0, dailyDate: today },
  )
}

function App() {
  // --- Calibration & Safe Area state (persisted in localStorage) ---
  const [presets, setPresets] = useState<CalibrationPreset[]>(() =>
    loadFromStorage<CalibrationPreset[]>(
      STORAGE_KEYS.CALIBRATION_PRESETS,
      DEFAULT_CALIBRATION_PRESETS,
    ),
  )
  const [activePresetId, setActivePresetId] = useState<string | null>(() =>
    loadFromStorage<string | null>(
      STORAGE_KEYS.ACTIVE_PRESET_ID,
      DEFAULT_CALIBRATION_PRESETS[0].id,
    ),
  )
  const [margins, setMargins] = useState<SafeAreaMargins>(() =>
    loadFromStorage<SafeAreaMargins>(STORAGE_KEYS.ACTIVE_MARGINS, ZERO_MARGINS),
  )
  const [isCalibrating, setIsCalibrating] = useState(false)

  // --- UI Density Preferences (persisted in localStorage) ---
  const [uiDensity, setUiDensity] = useState<UiDensityPreferences>(() => {
    const saved = loadFromStorage<Partial<UiDensityPreferences>>(
      STORAGE_KEYS.UI_DENSITY,
      DEFAULT_UI_DENSITY,
    )
    const validRight: RightSidebarDensity =
      saved.rightSidebarDensity === 'full' ||
      saved.rightSidebarDensity === 'mini' ||
      saved.rightSidebarDensity === 'hidden'
        ? saved.rightSidebarDensity
        : DEFAULT_UI_DENSITY.rightSidebarDensity
    return {
      isZenMode: Boolean(saved.isZenMode),
      rightSidebarDensity: validRight,
      isAnchorOpen: Boolean(saved.isAnchorOpen),
    }
  })

  const { isZenMode, rightSidebarDensity, isAnchorOpen } = uiDensity

  // --- Lessons & Templates state (persisted in localStorage) ---
  const [lessons, setLessons] = useState<Lesson[]>(() => {
    const saved = loadFromStorage<Lesson[]>(STORAGE_KEYS.LESSONS, DEFAULT_LESSONS)
    if (saved.length === 0) return DEFAULT_LESSONS
    return saved.map((lesson) => {
      const defLesson = DEFAULT_LESSONS.find((d) => d.id === lesson.id)
      if (!defLesson) return lesson
      return {
        ...lesson,
        desmosUrl: lesson.desmosUrl ?? defLesson.desmosUrl,
        bonus: lesson.bonus ?? defLesson.bonus,
        blocks: lesson.blocks.map((block) => {
          const defBlock = defLesson.blocks.find((db) => db.id === block.id)
          if (!defBlock) return block
          return {
            ...block,
            bonus: block.bonus ?? defBlock.bonus,
            teacherNote: block.teacherNote ?? defBlock.teacherNote,
          }
        }),
      }
    })
  })
  const [activeLessonId, setActiveLessonId] = useState<string>(() =>
    loadFromStorage<string>(STORAGE_KEYS.ACTIVE_LESSON_ID, DEFAULT_LESSONS[0].id),
  )
  const [lessonTemplates, setLessonTemplates] = useState<LessonTemplate[]>(() => {
    const saved = loadFromStorage<LessonTemplate[]>(
      STORAGE_KEYS.LESSON_TEMPLATES,
      DEFAULT_LESSON_TEMPLATES,
    )
    return saved.length > 0 ? saved : DEFAULT_LESSON_TEMPLATES
  })

  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === activeLessonId) ?? lessons[0],
    [lessons, activeLessonId],
  )

  // --- Active Block & Countdown Timer state ---
  const [activeBlockIndex, setActiveBlockIndex] = useState(0)
  const safeBlockIndex = Math.min(activeBlockIndex, Math.max(0, activeLesson.blocks.length - 1))
  const activeBlock = activeLesson.blocks[safeBlockIndex]
  const activeBlockKey = `${activeLesson.id}:${activeBlock.id}`

  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    () => (activeLesson.blocks[0]?.minutes ?? 5) * 60,
  )
  const [isTimerRunning, setIsTimerRunning] = useState(false)

  // Live clock (ticks every second so both timer & bell compass stay accurate)
  const [now, setNow] = useState<Date>(() => new Date())

  const totalLessonMinutes = useMemo(
    () => activeLesson.blocks.reduce((sum, b) => sum + b.minutes, 0),
    [activeLesson],
  )

  const [bellTime, setBellTime] = useState<string>(() =>
    loadFromStorage<string>(STORAGE_KEYS.BELL_TIME, getDefaultBellTime(totalLessonMinutes)),
  )

  // --- Display Modes & Layout state ---
  const [displayMode, setDisplayMode] = useState<DisplayMode>('content')
  const [modeBeforeBlackout, setModeBeforeBlackout] = useState<'content' | 'split'>('content')
  const [isQuickPeek, setIsQuickPeek] = useState(false)
  const [splitRatio, setSplitRatio] = useState<number>(() =>
    loadFromStorage<number>(STORAGE_KEYS.SPLIT_RATIO, 50),
  )
  const [splitBlackSide, setSplitBlackSide] = useState<SplitBlackSide>(() =>
    loadFromStorage<SplitBlackSide>(STORAGE_KEYS.SPLIT_BLACK_SIDE, 'left'),
  )
  const [timelineRevealMode, setTimelineRevealMode] = useState<TimelineRevealMode>('all')
  const [textScale, setTextScale] = useState<number>(() =>
    loadFromStorage<number>(STORAGE_KEYS.TEXT_SCALE, 1),
  )

  // --- Media, Whiteboard Drawing & Context-Aware Intermediate Results state ---
  const stageFileInputRef = useRef<HTMLInputElement | null>(null)
  const [mediaByBlock, setMediaByBlock] = useState<Record<string, StageMedia>>({})
  const [showMediaViewByBlock, setShowMediaViewByBlock] = useState<Record<string, boolean>>({})
  const [isDrawingActive, setIsDrawingActive] = useState(false)
  const [drawingTool, setDrawingTool] = useState<DrawingTool>('pen')
  const [penColorIndex, setPenColorIndex] = useState<1 | 2 | 3 | 4>(1)
  const [strokesByBlock, setStrokesByBlock] = useState<Record<string, DrawingStroke[]>>({})
  const [resultsByBlock, setResultsByBlock] = useState<Record<string, IntermediateResult[]>>(() =>
    loadFromStorage<Record<string, IntermediateResult[]>>(STORAGE_KEYS.INTERMEDIATE_RESULTS, {}),
  )
  const [isResultsBarOpen, setIsResultsBarOpen] = useState(false)
  const [resultsFocusSignal, setResultsFocusSignal] = useState(0)

  // --- Non-Destructive Engagement Overlays: Desmos, Class Points, Games & Bonus, Teacher HUD ---
  const [isDesmosOpen, setIsDesmosOpen] = useState(false)
  const [hasOpenedDesmos, setHasOpenedDesmos] = useState(false)
  const [customDesmosUrlByLesson, setCustomDesmosUrlByLesson] = useState<Record<string, string>>({})

  const [classPointsRecords, setClassPointsRecords] = useState<ClassPointsRecord[]>(() =>
    normalizeClassPointsForToday(
      loadFromStorage<ClassPointsRecord[]>(STORAGE_KEYS.CLASS_POINTS, createDefaultClassPoints()),
    ),
  )
  const [activeClassName, setActiveClassName] = useState<string>(() =>
    loadFromStorage<string>(STORAGE_KEYS.ACTIVE_CLASS_NAME, 'כיתה ח׳1'),
  )
  const [pointsPulseId, setPointsPulseId] = useState(0)
  const [showFloatingPointToast, setShowFloatingPointToast] = useState(false)

  const [isGamesOpen, setIsGamesOpen] = useState(false)
  const [localGames, setLocalGames] = useState<LocalGameConfig[]>(() =>
    loadFromStorage<LocalGameConfig[]>(STORAGE_KEYS.LOCAL_GAMES, DEFAULT_LOCAL_GAMES),
  )

  const [isTeacherHudVisible, setIsTeacherHudVisible] = useState(false)

  // Track created Object URLs so we revoke them cleanly on unmount
  const objectUrlsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    const urls = objectUrlsRef.current
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls.clear()
    }
  }, [])

  // --- Modals & Fullscreen ---
  const [isLessonSetupOpen, setIsLessonSetupOpen] = useState(false)
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  // --- Persist to localStorage ---
  useEffect(() => saveToStorage(STORAGE_KEYS.CALIBRATION_PRESETS, presets), [presets])
  useEffect(() => saveToStorage(STORAGE_KEYS.ACTIVE_PRESET_ID, activePresetId), [activePresetId])
  useEffect(() => saveToStorage(STORAGE_KEYS.ACTIVE_MARGINS, margins), [margins])
  useEffect(() => saveToStorage(STORAGE_KEYS.UI_DENSITY, uiDensity), [uiDensity])
  useEffect(() => saveToStorage(STORAGE_KEYS.LESSONS, lessons), [lessons])
  useEffect(() => saveToStorage(STORAGE_KEYS.ACTIVE_LESSON_ID, activeLessonId), [activeLessonId])
  useEffect(() => saveToStorage(STORAGE_KEYS.LESSON_TEMPLATES, lessonTemplates), [lessonTemplates])
  useEffect(() => saveToStorage(STORAGE_KEYS.SPLIT_RATIO, splitRatio), [splitRatio])
  useEffect(() => saveToStorage(STORAGE_KEYS.SPLIT_BLACK_SIDE, splitBlackSide), [splitBlackSide])
  useEffect(() => saveToStorage(STORAGE_KEYS.TEXT_SCALE, textScale), [textScale])
  useEffect(() => saveToStorage(STORAGE_KEYS.BELL_TIME, bellTime), [bellTime])
  useEffect(
    () => saveToStorage(STORAGE_KEYS.INTERMEDIATE_RESULTS, resultsByBlock),
    [resultsByBlock],
  )
  useEffect(() => saveToStorage(STORAGE_KEYS.CLASS_POINTS, classPointsRecords), [classPointsRecords])
  useEffect(() => saveToStorage(STORAGE_KEYS.ACTIVE_CLASS_NAME, activeClassName), [activeClassName])
  useEffect(() => saveToStorage(STORAGE_KEYS.LOCAL_GAMES, localGames), [localGames])

  // Brief subtle floating +1 toast ONLY when Right Sidebar is collapsed/mini or in Zen Mode
  useEffect(() => {
    if (pointsPulseId === 0) return
    if (!isZenMode && rightSidebarDensity === 'full') return
    const startId = window.setTimeout(() => setShowFloatingPointToast(true), 0)
    const endId = window.setTimeout(() => setShowFloatingPointToast(false), 750)
    return () => {
      window.clearTimeout(startId)
      window.clearTimeout(endId)
    }
  }, [pointsPulseId, isZenMode, rightSidebarDensity])

  // --- 1-Second Interval for Clock & Active Timer ---
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date())
      if (isTimerRunning) {
        setRemainingSeconds((prev) => prev - 1)
      }
    }, 1000)
    return () => window.clearInterval(id)
  }, [isTimerRunning])

  // --- Fullscreen Change Listener ---
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  // --- UI Density Actions (KeyZ, KeyR, KeyA) ---
  const handleToggleZenMode = useCallback(() => {
    setUiDensity((prev) => ({ ...prev, isZenMode: !prev.isZenMode }))
  }, [])

  const handleCycleRightSidebar = useCallback(() => {
    setUiDensity((prev) => {
      const nextMap: Record<RightSidebarDensity, RightSidebarDensity> = {
        full: 'mini',
        mini: 'hidden',
        hidden: 'full',
      }
      return {
        ...prev,
        rightSidebarDensity: nextMap[prev.rightSidebarDensity],
      }
    })
  }, [])

  const handleToggleAnchor = useCallback(() => {
    setUiDensity((prev) => ({ ...prev, isAnchorOpen: !prev.isAnchorOpen }))
  }, [])

  // --- Media Loading (Paste, Drag-and-Drop, File Picker) ---
  const handleUploadFile = useCallback(
    (file: File) => {
      const isPdf =
        file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
      const isImage = file.type.startsWith('image/')

      if (isImage) {
        const url = URL.createObjectURL(file)
        objectUrlsRef.current.add(url)
        setMediaByBlock((prev) => {
          const existing = prev[activeBlockKey]
          if (existing?.type === 'image') {
            URL.revokeObjectURL(existing.url)
            objectUrlsRef.current.delete(existing.url)
          }
          return {
            ...prev,
            [activeBlockKey]: {
              type: 'image',
              url,
              name: file.name || 'תמונה מהלוח',
            },
          }
        })
        setShowMediaViewByBlock((prev) => ({ ...prev, [activeBlockKey]: true }))
        return
      }

      if (isPdf) {
        file
          .arrayBuffer()
          .then((buffer) => {
            setMediaByBlock((prev) => {
              const existing = prev[activeBlockKey]
              if (existing?.type === 'image') {
                URL.revokeObjectURL(existing.url)
                objectUrlsRef.current.delete(existing.url)
              }
              return {
                ...prev,
                [activeBlockKey]: {
                  type: 'pdf',
                  data: new Uint8Array(buffer),
                  name: file.name || 'מסמך PDF',
                  page: 1,
                },
              }
            })
            setShowMediaViewByBlock((prev) => ({ ...prev, [activeBlockKey]: true }))
          })
          .catch(() => {
            // Ignore unreadable file errors
          })
      }
    },
    [activeBlockKey],
  )

  // Global Ctrl+V Paste listener for images when NOT typing in a text field
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      if (isEditableTarget(event.target)) return
      if (isEditorOpen || isShortcutsOpen || isCalibrating || isLessonSetupOpen) return

      const clipboardData = event.clipboardData
      if (!clipboardData) return

      if (clipboardData.items) {
        for (const item of Array.from(clipboardData.items)) {
          if (item.type.startsWith('image/')) {
            const blob = item.getAsFile()
            if (blob) {
              event.preventDefault()
              handleUploadFile(blob)
              return
            }
          }
        }
      }

      if (clipboardData.files && clipboardData.files.length > 0) {
        const imageFile = Array.from(clipboardData.files).find((f) =>
          f.type.startsWith('image/'),
        )
        if (imageFile) {
          event.preventDefault()
          handleUploadFile(imageFile)
        }
      }
    }

    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [handleUploadFile, isCalibrating, isEditorOpen, isLessonSetupOpen, isShortcutsOpen])

  const handleRemoveMedia = useCallback(() => {
    setMediaByBlock((prev) => {
      const existing = prev[activeBlockKey]
      if (!existing) return prev
      if (existing.type === 'image') {
        URL.revokeObjectURL(existing.url)
        objectUrlsRef.current.delete(existing.url)
      }
      const next = { ...prev }
      delete next[activeBlockKey]
      return next
    })
  }, [activeBlockKey])

  const handleChangePdfPage = useCallback(
    (page: number) => {
      setMediaByBlock((prev) => {
        const existing = prev[activeBlockKey]
        if (!existing || existing.type !== 'pdf') return prev
        return {
          ...prev,
          [activeBlockKey]: { ...existing, page },
        }
      })
    },
    [activeBlockKey],
  )

  const handleToggleMediaView = useCallback(() => {
    setShowMediaViewByBlock((prev) => ({
      ...prev,
      [activeBlockKey]: !(prev[activeBlockKey] ?? true),
    }))
  }, [activeBlockKey])

  // --- Whiteboard Drawing Actions ---
  const handleToggleDrawing = useCallback(() => {
    setIsDrawingActive((prev) => !prev)
  }, [])

  const handleSelectPenColor = useCallback((digit: 1 | 2 | 3 | 4) => {
    setPenColorIndex(digit)
    setDrawingTool('pen')
  }, [])

  const handleSelectHighlighter = useCallback(() => {
    setDrawingTool('highlighter')
  }, [])

  const handleCommitStroke = useCallback(
    (stroke: DrawingStroke) => {
      setStrokesByBlock((prev) => ({
        ...prev,
        [activeBlockKey]: [...(prev[activeBlockKey] ?? []), stroke],
      }))
    },
    [activeBlockKey],
  )

  const handleUndoStroke = useCallback(() => {
    setStrokesByBlock((prev) => {
      const existing = prev[activeBlockKey]
      if (!existing || existing.length === 0) return prev
      return {
        ...prev,
        [activeBlockKey]: existing.slice(0, -1),
      }
    })
  }, [activeBlockKey])

  const handleClearStrokes = useCallback(() => {
    setStrokesByBlock((prev) => {
      if (!prev[activeBlockKey] || prev[activeBlockKey].length === 0) return prev
      return {
        ...prev,
        [activeBlockKey]: [],
      }
    })
  }, [activeBlockKey])

  // --- Context-Aware Intermediate Results Actions (KeyI) ---
  const activeResults = resultsByBlock[activeBlockKey] ?? []

  const handleOpenIntermediateResults = useCallback(() => {
    if (isZenMode) return
    if (activeResults.length === 0 && isResultsBarOpen) {
      setIsResultsBarOpen(false)
      return
    }
    setIsResultsBarOpen(true)
    setResultsFocusSignal((n) => n + 1)
  }, [activeResults.length, isResultsBarOpen, isZenMode])

  const handleAddResult = useCallback(
    (text: string) => {
      const item: IntermediateResult = {
        id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        text,
      }
      setResultsByBlock((prev) => ({
        ...prev,
        [activeBlockKey]: [...(prev[activeBlockKey] ?? []), item],
      }))
    },
    [activeBlockKey],
  )

  const handleUpdateResult = useCallback(
    (id: string, text: string) => {
      setResultsByBlock((prev) => ({
        ...prev,
        [activeBlockKey]: (prev[activeBlockKey] ?? []).map((r) =>
          r.id === id ? { ...r, text } : r,
        ),
      }))
    },
    [activeBlockKey],
  )

  const handleDeleteResult = useCallback(
    (id: string) => {
      setResultsByBlock((prev) => {
        const remaining = (prev[activeBlockKey] ?? []).filter((r) => r.id !== id)
        if (remaining.length === 0) {
          setIsResultsBarOpen(false)
        }
        return {
          ...prev,
          [activeBlockKey]: remaining,
        }
      })
    },
    [activeBlockKey],
  )

  const handleClearResults = useCallback(() => {
    setResultsByBlock((prev) => {
      const next = { ...prev }
      delete next[activeBlockKey]
      return next
    })
    setIsResultsBarOpen(false)
  }, [activeBlockKey])

  // --- Persistent Desmos Overlay Actions (KeyD) ---
  const handleToggleDesmos = useCallback(() => {
    setIsDesmosOpen((prev) => {
      const next = !prev
      if (next) {
        setHasOpenedDesmos(true)
        setIsGamesOpen(false)
      }
      return next
    })
  }, [])

  // --- Class Points / Carrots Actions (KeyP / Shift+KeyP) ---
  const activeClassPoints = useMemo(
    () =>
      classPointsRecords.find((r) => r.className === activeClassName) ?? classPointsRecords[0],
    [classPointsRecords, activeClassName],
  )

  const handleAddClassPoint = useCallback(() => {
    const today = getTodayDateString()
    setClassPointsRecords((prev) =>
      prev.map((rec) =>
        rec.className === activeClassPoints.className
          ? {
              ...rec,
              dailyDate: today,
              dailyPoints: (rec.dailyDate === today ? rec.dailyPoints : 0) + 1,
              cumulativePoints: rec.cumulativePoints + 1,
            }
          : rec,
      ),
    )
    setPointsPulseId((n) => n + 1)
  }, [activeClassPoints.className])

  const handleSubtractClassPointSilent = useCallback(() => {
    const today = getTodayDateString()
    setClassPointsRecords((prev) =>
      prev.map((rec) =>
        rec.className === activeClassPoints.className
          ? {
              ...rec,
              dailyDate: today,
              dailyPoints: Math.max(0, (rec.dailyDate === today ? rec.dailyPoints : 0) - 1),
              cumulativePoints: Math.max(0, rec.cumulativePoints - 1),
            }
          : rec,
      ),
    )
  }, [activeClassPoints.className])

  const handleUpdatePointsGoal = useCallback(
    (goal: number) => {
      setClassPointsRecords((prev) =>
        prev.map((rec) =>
          rec.className === activeClassPoints.className
            ? { ...rec, rewardGoal: goal }
            : rec,
        ),
      )
    },
    [activeClassPoints.className],
  )

  const handleAddClassRecord = useCallback((name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    const today = getTodayDateString()
    setClassPointsRecords((prev) => {
      if (prev.some((r) => r.className === trimmed)) return prev
      return [
        ...prev,
        {
          className: trimmed,
          dailyPoints: 0,
          dailyDate: today,
          rewardGoal: 10,
          cumulativePoints: 0,
        },
      ]
    })
    setActiveClassName(trimmed)
  }, [])

  const handleResetDailyPoints = useCallback(() => {
    const today = getTodayDateString()
    setClassPointsRecords((prev) =>
      prev.map((rec) =>
        rec.className === activeClassPoints.className
          ? { ...rec, dailyPoints: 0, dailyDate: today }
          : rec,
      ),
    )
  }, [activeClassPoints.className])

  // --- Modular Games & Bonus Drawer Actions (KeyG) ---
  const handleToggleGames = useCallback(() => {
    setIsGamesOpen((prev) => {
      const next = !prev
      if (next) {
        setIsDesmosOpen(false)
      }
      return next
    })
  }, [])

  const handleAddLocalGame = useCallback((game: LocalGameConfig) => {
    setLocalGames((prev) => [...prev, game])
  }, [])

  const handleDeleteLocalGame = useCallback((id: string) => {
    setLocalGames((prev) => prev.filter((g) => g.id !== id))
  }, [])

  // --- Lesson Loader, Templates & JSON Import Actions ---
  const activateLessonWithMetadata = useCallback(
    (lesson: Lesson, appendToLessons: boolean) => {
      if (appendToLessons) {
        setLessons((prev) => [lesson, ...prev])
      }
      setActiveLessonId(lesson.id)
      setActiveBlockIndex(0)
      setRemainingSeconds((lesson.blocks[0]?.minutes ?? 5) * 60)
      setIsTimerRunning(false)
      setIsQuickPeek(false)
      setIsDesmosOpen(false)
      setIsGamesOpen(false)
      setIsResultsBarOpen(false)

      const firstBlockMode = lesson.blocks[0]?.mode
      setDisplayMode(firstBlockMode ?? 'content')

      if (lesson.revealMode) {
        setTimelineRevealMode(lesson.revealMode)
      }

      const targetClass = lesson.className?.trim()
      if (targetClass || lesson.rewardGoal) {
        const today = getTodayDateString()
        const resolvedClassName = targetClass || activeClassPoints.className
        setClassPointsRecords((prev) => {
          const exists = prev.some((r) => r.className === resolvedClassName)
          if (exists) {
            if (!lesson.rewardGoal) return prev
            return prev.map((r) =>
              r.className === resolvedClassName
                ? { ...r, rewardGoal: lesson.rewardGoal! }
                : r,
            )
          }
          return [
            ...prev,
            {
              className: resolvedClassName,
              dailyPoints: 0,
              dailyDate: today,
              rewardGoal: lesson.rewardGoal ?? 10,
              cumulativePoints: 0,
            },
          ]
        })
        if (targetClass) {
          setActiveClassName(targetClass)
        }
      }
    },
    [activeClassPoints.className],
  )

  const handleLoadTemplate = useCallback(
    (template: LessonTemplate) => {
      const clonedLesson: Lesson = {
        ...structuredClone(template.lesson),
        id: `lesson-tpl-${Date.now()}`,
      }
      activateLessonWithMetadata(clonedLesson, true)
    },
    [activateLessonWithMetadata],
  )

  const handleImportLesson = useCallback(
    (imported: Lesson) => {
      activateLessonWithMetadata(imported, true)
    },
    [activateLessonWithMetadata],
  )

  const handleSaveTemplate = useCallback((updated: LessonTemplate) => {
    setLessonTemplates((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
  }, [])

  const handleDeleteTemplate = useCallback((id: string) => {
    setLessonTemplates((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const handleSaveCurrentAsTemplate = useCallback(
    (name: string) => {
      const { id: _discard, ...lessonWithoutId } = structuredClone(activeLesson)
      void _discard
      const newTpl: LessonTemplate = {
        id: `tpl-custom-${Date.now()}`,
        name: name.trim(),
        description: `נשמר מתוך "${activeLesson.title}" (${activeLesson.blocks.length} מקטעים)`,
        lesson: lessonWithoutId,
      }
      setLessonTemplates((prev) => [...prev, newTpl])
    },
    [activeLesson],
  )

  const handleResetTemplates = useCallback(() => {
    setLessonTemplates(DEFAULT_LESSON_TEMPLATES)
  }, [])

  // --- Navigation & Timer Actions ---
  const goToBlock = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(activeLesson.blocks.length - 1, index))
      const destBlock = activeLesson.blocks[clamped]
      setActiveBlockIndex(clamped)
      setRemainingSeconds((destBlock?.minutes ?? 5) * 60)
      setIsResultsBarOpen(false)
      if (destBlock?.mode) {
        setIsQuickPeek(false)
        setDisplayMode(destBlock.mode)
      }
    },
    [activeLesson.blocks],
  )

  const handleNextBlock = useCallback(() => {
    if (safeBlockIndex < activeLesson.blocks.length - 1) {
      goToBlock(safeBlockIndex + 1)
    }
  }, [safeBlockIndex, activeLesson.blocks.length, goToBlock])

  const handlePrevBlock = useCallback(() => {
    if (safeBlockIndex > 0) {
      goToBlock(safeBlockIndex - 1)
    }
  }, [safeBlockIndex, goToBlock])

  const handleToggleTimer = useCallback(() => {
    setIsTimerRunning((prev) => !prev)
  }, [])

  const handleResetTimer = useCallback(() => {
    setRemainingSeconds((activeBlock?.minutes ?? 5) * 60)
    setIsTimerRunning(false)
  }, [activeBlock])

  const handleAdjustMinutes = useCallback((deltaMinutes: number) => {
    setRemainingSeconds((prev) => prev + deltaMinutes * 60)
  }, [])

  // --- Display Mode & Quick-Peek Actions ---
  const handleChangeDisplayMode = useCallback(
    (mode: DisplayMode) => {
      if (mode === 'blackout') {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur()
        }
        if (displayMode !== 'blackout') {
          setModeBeforeBlackout(displayMode)
        }
        setDisplayMode('blackout')
      } else {
        if (mode !== 'split') {
          setIsQuickPeek(false)
        }
        setIsDesmosOpen(false)
        setIsGamesOpen(false)
        setDisplayMode(mode)
      }
    },
    [displayMode],
  )

  const handleToggleBlackout = useCallback(() => {
    if (displayMode === 'blackout') {
      setDisplayMode(modeBeforeBlackout)
    } else {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur()
      }
      setModeBeforeBlackout(displayMode)
      setDisplayMode('blackout')
    }
  }, [displayMode, modeBeforeBlackout])

  const handleToggleSplit = useCallback(() => {
    setIsDesmosOpen(false)
    setIsGamesOpen(false)
    setDisplayMode((prev) => {
      if (prev === 'split') {
        setIsQuickPeek(false)
        return 'content'
      }
      return 'split'
    })
  }, [])

  const handleToggleQuickPeek = useCallback(() => {
    if (displayMode === 'split') {
      setIsQuickPeek((prev) => !prev)
    }
  }, [displayMode])

  const handleToggleTimelineReveal = useCallback(() => {
    setTimelineRevealMode((prev) => (prev === 'all' ? 'now-next' : 'all'))
  }, [])

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        // Ignore browser fullscreen denial
      })
    } else {
      document.exitFullscreen?.().catch(() => {
        // Ignore exit error
      })
    }
  }, [])

  const handleToggleShortcuts = useCallback(() => {
    setIsShortcutsOpen((prev) => !prev)
  }, [])

  const handleEscape = useCallback(() => {
    if (isShortcutsOpen) {
      setIsShortcutsOpen(false)
      return
    }
    if (isLessonSetupOpen) {
      setIsLessonSetupOpen(false)
      return
    }
    if (isEditorOpen) {
      setIsEditorOpen(false)
      return
    }
    if (isCalibrating) {
      setIsCalibrating(false)
      return
    }
    if (isGamesOpen) {
      setIsGamesOpen(false)
      return
    }
    if (isDesmosOpen) {
      setIsDesmosOpen(false)
      return
    }
    if (isDrawingActive) {
      setIsDrawingActive(false)
      return
    }
    if (isResultsBarOpen && activeResults.length === 0) {
      setIsResultsBarOpen(false)
      return
    }
    if (displayMode !== 'content') {
      setIsQuickPeek(false)
      setDisplayMode('content')
    }
  }, [
    activeResults.length,
    displayMode,
    isCalibrating,
    isDesmosOpen,
    isDrawingActive,
    isEditorOpen,
    isGamesOpen,
    isLessonSetupOpen,
    isResultsBarOpen,
    isShortcutsOpen,
  ])

  // --- Calibration Actions ---
  const handleChangeMargins = useCallback((next: SafeAreaMargins) => {
    setMargins(next)
    setActivePresetId(null)
  }, [])

  const handleSwitchUnit = useCallback((unit: MarginUnit) => {
    setMargins((prev) => {
      if (prev.unit === unit) return prev
      const w = Math.max(1, window.innerWidth)
      const h = Math.max(1, window.innerHeight)
      if (unit === 'px') {
        return {
          top: Math.round((prev.top / 100) * h),
          bottom: Math.round((prev.bottom / 100) * h),
          left: Math.round((prev.left / 100) * w),
          right: Math.round((prev.right / 100) * w),
          unit: 'px',
        }
      }
      return {
        top: Math.round(((prev.top / h) * 100) * 2) / 2,
        bottom: Math.round(((prev.bottom / h) * 100) * 2) / 2,
        left: Math.round(((prev.left / w) * 100) * 2) / 2,
        right: Math.round(((prev.right / w) * 100) * 2) / 2,
        unit: '%',
      }
    })
    setActivePresetId(null)
  }, [])

  const handleResetMargins = useCallback(() => {
    setMargins({ ...ZERO_MARGINS, unit: margins.unit })
    const fullPreset = presets.find(
      (p) =>
        p.margins.top === 0 &&
        p.margins.bottom === 0 &&
        p.margins.left === 0 &&
        p.margins.right === 0,
    )
    setActivePresetId(fullPreset?.id ?? null)
  }, [margins.unit, presets])

  const handleSelectPreset = useCallback((preset: CalibrationPreset) => {
    setMargins({ ...preset.margins })
    setActivePresetId(preset.id)
  }, [])

  const handleSavePreset = useCallback(
    (name: string) => {
      const existing = presets.find((p) => p.name.trim() === name.trim())
      if (existing) {
        const updated = presets.map((p) =>
          p.id === existing.id ? { ...p, margins: { ...margins } } : p,
        )
        setPresets(updated)
        setActivePresetId(existing.id)
      } else {
        const created: CalibrationPreset = {
          id: `preset-${Date.now()}`,
          name: name.trim(),
          margins: { ...margins },
        }
        setPresets((prev) => [...prev, created])
        setActivePresetId(created.id)
      }
    },
    [margins, presets],
  )

  const handleDeletePreset = useCallback(
    (id: string) => {
      setPresets((prev) => prev.filter((p) => p.id !== id))
      if (activePresetId === id) {
        setActivePresetId(null)
      }
    },
    [activePresetId],
  )

  // --- Lesson Management Actions ---
  const handleSelectLesson = useCallback(
    (lessonId: string) => {
      const found = lessons.find((l) => l.id === lessonId)
      if (!found) return
      activateLessonWithMetadata(found, false)
    },
    [activateLessonWithMetadata, lessons],
  )

  const handleSaveLesson = useCallback((updated: Lesson) => {
    setLessons((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
    setActiveBlockIndex((prevIdx) => {
      const nextIdx = Math.min(prevIdx, Math.max(0, updated.blocks.length - 1))
      setRemainingSeconds((updated.blocks[nextIdx]?.minutes ?? 5) * 60)
      return nextIdx
    })
  }, [])

  const handleCreateNewLesson = useCallback(() => {
    const newLesson: Lesson = {
      id: `lesson-${Date.now()}`,
      title: 'שיעור מתמטיקה חדש',
      grade: 'כיתה ח׳',
      subject: 'מתמטיקה',
      desmosUrl: 'https://www.desmos.com/calculator',
      blocks: [
        {
          id: `blk-${Date.now()}-1`,
          title: 'פתיחה',
          minutes: 5,
          tag: 'פתיחה',
          content: 'הציגו כאן את שאלת הפתיחה עם נוסחאות כמו $y = mx + b$.',
        },
        {
          id: `blk-${Date.now()}-2`,
          title: 'תרגול כיתתי',
          minutes: 15,
          tag: 'תרגול',
          content: '1. תרגיל ראשון\n2. תרגיל שני',
        },
      ],
      anchors: [
        {
          id: `anc-${Date.now()}-1`,
          title: 'נוסחת מפתח',
          accent: 'sky',
          content: '$$y = mx + b$$',
        },
      ],
    }
    setLessons((prev) => [...prev, newLesson])
    setActiveLessonId(newLesson.id)
    setActiveBlockIndex(0)
    setRemainingSeconds(newLesson.blocks[0].minutes * 60)
    setIsTimerRunning(false)
  }, [])

  const handleResetDefaultLessons = useCallback(() => {
    setLessons(DEFAULT_LESSONS)
    setActiveLessonId(DEFAULT_LESSONS[0].id)
    setActiveBlockIndex(0)
    setRemainingSeconds(DEFAULT_LESSONS[0].blocks[0].minutes * 60)
    setIsTimerRunning(false)
  }, [])

  // --- Wire physical event.code Keyboard Shortcuts ---
  const shortcutHandlers = useMemo(
    () => ({
      onToggleTimer: handleToggleTimer,
      onNextBlock: handleNextBlock,
      onPrevBlock: handlePrevBlock,
      onAddMinute: () => handleAdjustMinutes(1),
      onSubtractMinute: () => handleAdjustMinutes(-1),
      onToggleBlackout: handleToggleBlackout,
      onToggleSplit: handleToggleSplit,
      onToggleAnchor: handleToggleAnchor,
      onToggleTimelineReveal: handleToggleTimelineReveal,
      onToggleFullscreen: handleToggleFullscreen,
      onToggleDrawing: handleToggleDrawing,
      onSelectPenColor: handleSelectPenColor,
      onSelectHighlighter: handleSelectHighlighter,
      onUndoStroke: handleUndoStroke,
      onClearStrokes: handleClearStrokes,
      onToggleQuickPeek: handleToggleQuickPeek,
      onToggleDesmos: handleToggleDesmos,
      onAddClassPoint: handleAddClassPoint,
      onSubtractClassPoint: handleSubtractClassPointSilent,
      onToggleGames: handleToggleGames,
      onToggleShortcuts: handleToggleShortcuts,
      onToggleZenMode: handleToggleZenMode,
      onCycleRightSidebar: handleCycleRightSidebar,
      onOpenIntermediateResults: handleOpenIntermediateResults,
      onSetTeacherHudVisible: setIsTeacherHudVisible,
      onEscape: handleEscape,
      isBlackout: displayMode === 'blackout',
      isShortcutsOpen,
      isModalBlocking: isEditorOpen || isShortcutsOpen || isLessonSetupOpen,
    }),
    [
      handleToggleTimer,
      handleNextBlock,
      handlePrevBlock,
      handleAdjustMinutes,
      handleToggleBlackout,
      handleToggleSplit,
      handleToggleAnchor,
      handleToggleTimelineReveal,
      handleToggleFullscreen,
      handleToggleDrawing,
      handleSelectPenColor,
      handleSelectHighlighter,
      handleUndoStroke,
      handleClearStrokes,
      handleToggleQuickPeek,
      handleToggleDesmos,
      handleAddClassPoint,
      handleSubtractClassPointSilent,
      handleToggleGames,
      handleToggleShortcuts,
      handleToggleZenMode,
      handleCycleRightSidebar,
      handleOpenIntermediateResults,
      handleEscape,
      displayMode,
      isEditorOpen,
      isLessonSetupOpen,
      isShortcutsOpen,
    ],
  )

  useKeyboardShortcuts(shortcutHandlers)

  const activePreset = useMemo(
    () => presets.find((p) => p.id === activePresetId) ?? null,
    [presets, activePresetId],
  )

  const activeMedia = mediaByBlock[activeBlockKey] ?? null
  const activeShowMediaView = showMediaViewByBlock[activeBlockKey] ?? true
  const activeStrokes = strokesByBlock[activeBlockKey] ?? []

  const activeDesmosUrl =
    customDesmosUrlByLesson[activeLesson.id] ??
    activeLesson.desmosUrl ??
    'https://www.desmos.com/calculator'

  const zenTimer = formatCountdown(remainingSeconds)

  return (
    <>
      <SafeAreaFrame
        margins={margins}
        isCalibrating={isCalibrating}
        presets={presets}
        activePresetId={activePresetId}
        onChangeMargins={handleChangeMargins}
        onSwitchUnit={handleSwitchUnit}
        onResetMargins={handleResetMargins}
        onSelectPreset={handleSelectPreset}
        onSavePreset={handleSavePreset}
        onDeletePreset={handleDeletePreset}
        onCloseCalibration={() => setIsCalibrating(false)}
      >
        {/* Auto-Hiding Top Toolbar + Single Discreet Corner Menu (⚙️) — 0px layout footprint */}
        <TopControlBar
          lessons={lessons}
          activeLesson={activeLesson}
          displayMode={displayMode}
          isZenMode={isZenMode}
          rightSidebarDensity={rightSidebarDensity}
          isAnchorOpen={isAnchorOpen}
          isCalibrating={isCalibrating}
          isDesmosOpen={isDesmosOpen}
          hasDesmosLoaded={hasOpenedDesmos}
          isGamesOpen={isGamesOpen}
          isDrawingActive={isDrawingActive}
          isFullscreen={isFullscreen}
          textScale={textScale}
          activePreset={activePreset}
          presets={presets}
          onSelectLesson={handleSelectLesson}
          onChangeDisplayMode={handleChangeDisplayMode}
          onToggleZenMode={handleToggleZenMode}
          onCycleRightSidebar={handleCycleRightSidebar}
          onToggleAnchor={handleToggleAnchor}
          onToggleCalibration={() => setIsCalibrating((prev) => !prev)}
          onToggleDesmos={handleToggleDesmos}
          onToggleGames={handleToggleGames}
          onToggleDrawing={handleToggleDrawing}
          onOpenIntermediateResults={handleOpenIntermediateResults}
          onTriggerMediaUpload={() => stageFileInputRef.current?.click()}
          onSelectPreset={handleSelectPreset}
          onChangeTextScale={(delta) =>
            setTextScale((prev) => Math.round(Math.max(0.8, Math.min(1.5, prev + delta)) * 10) / 10)
          }
          onOpenLessonSetup={() => setIsLessonSetupOpen(true)}
          onOpenEditor={() => setIsEditorOpen(true)}
          onOpenShortcuts={handleToggleShortcuts}
          onToggleFullscreen={handleToggleFullscreen}
        />

        {/* Three-Zone Layout inside Safe Area (RTL order: Right Sidebar -> Center Stage -> Left Anchor) */}
        <div className="relative flex-1 min-h-0 flex overflow-hidden">
          <RightTimelineSidebar
            density={isZenMode ? 'hidden' : rightSidebarDensity}
            blocks={activeLesson.blocks}
            activeBlockIndex={safeBlockIndex}
            remainingSeconds={remainingSeconds}
            isTimerRunning={isTimerRunning}
            now={now}
            bellTime={bellTime}
            revealMode={timelineRevealMode}
            classPointsRecords={classPointsRecords}
            activeClassPoints={activeClassPoints}
            pointsPulseId={pointsPulseId}
            onCycleDensity={handleCycleRightSidebar}
            onSelectClass={setActiveClassName}
            onAddClassPoint={handleAddClassPoint}
            onUpdatePointsGoal={handleUpdatePointsGoal}
            onAddClassRecord={handleAddClassRecord}
            onResetDailyPoints={handleResetDailyPoints}
            onSelectBlock={goToBlock}
            onPrevBlock={handlePrevBlock}
            onNextBlock={handleNextBlock}
            onToggleTimer={handleToggleTimer}
            onResetTimer={handleResetTimer}
            onAdjustMinutes={handleAdjustMinutes}
            onChangeBellTime={setBellTime}
            onToggleRevealMode={handleToggleTimelineReveal}
          />

          {/* Center Stage + Non-Destructive Center Overlays (Desmos & Games/Bonus) */}
          <div className="relative flex-1 min-w-0 h-full overflow-hidden flex">
            <CenterStage
              block={activeBlock}
              blockIndex={safeBlockIndex}
              totalBlocks={activeLesson.blocks.length}
              displayMode={displayMode}
              isZenMode={isZenMode}
              isQuickPeek={isQuickPeek}
              splitRatio={splitRatio}
              splitBlackSide={splitBlackSide}
              textScale={textScale}
              media={activeMedia}
              showMediaView={activeShowMediaView}
              isDrawingActive={isDrawingActive}
              drawingTool={drawingTool}
              penColorIndex={penColorIndex}
              strokes={activeStrokes}
              intermediateResults={activeResults}
              isResultsOpen={isResultsBarOpen}
              resultsFocusSignal={resultsFocusSignal}
              fileInputRef={stageFileInputRef}
              onChangeSplitRatio={setSplitRatio}
              onFlipSplitSide={() =>
                setSplitBlackSide((prev) => (prev === 'left' ? 'right' : 'left'))
              }
              onToggleQuickPeek={handleToggleQuickPeek}
              onUploadFile={handleUploadFile}
              onToggleMediaView={handleToggleMediaView}
              onRemoveMedia={handleRemoveMedia}
              onChangePdfPage={handleChangePdfPage}
              onToggleDrawing={handleToggleDrawing}
              onCommitStroke={handleCommitStroke}
              onSelectPenColor={handleSelectPenColor}
              onSelectHighlighter={handleSelectHighlighter}
              onUndoStroke={handleUndoStroke}
              onClearStrokes={handleClearStrokes}
              onOpenResultsBar={handleOpenIntermediateResults}
              onCloseResultsBar={() => setIsResultsBarOpen(false)}
              onAddResult={handleAddResult}
              onUpdateResult={handleUpdateResult}
              onDeleteResult={handleDeleteResult}
              onClearResults={handleClearResults}
            />

            {/* Persistent Desmos Overlay — hidden via CSS display:none so graphs never reset */}
            <DesmosOverlay
              isOpen={isDesmosOpen}
              hasEverOpened={hasOpenedDesmos}
              url={activeDesmosUrl}
              onChangeUrl={(nextUrl) =>
                setCustomDesmosUrlByLesson((prev) => ({
                  ...prev,
                  [activeLesson.id]: nextUrl,
                }))
              }
              onClose={() => setIsDesmosOpen(false)}
            />

            {/* Modular Games & Bonus Drawer Overlay (KeyG) */}
            <GamesBonusDrawer
              isOpen={isGamesOpen}
              blockBonus={activeBlock.bonus}
              lessonBonus={activeLesson.bonus}
              localGames={localGames}
              onAddLocalGame={handleAddLocalGame}
              onDeleteLocalGame={handleDeleteLocalGame}
              onAwardClassPoint={handleAddClassPoint}
              onClose={() => setIsGamesOpen(false)}
            />
          </div>

          <LeftAnchorSidebar
            anchors={activeLesson.anchors}
            isOpen={!isZenMode && isAnchorOpen}
            onClose={() => setUiDensity((prev) => ({ ...prev, isAnchorOpen: false }))}
          />

          {/* Zen Mode Minimal Discreet Countdown Timer ONLY */}
          {isZenMode && (
            <button
              id="zen-countdown-timer"
              type="button"
              onClick={handleToggleTimer}
              title="טיימר מצב זן — Space להפעלה/השהיה · Z ליציאה ממצב זן"
              className={`absolute top-3 right-3 z-30 inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 backdrop-blur-xs transition-opacity opacity-65 hover:opacity-100 ${
                zenTimer.isOvertime
                  ? 'border-rose-500/50 bg-rose-950/70 text-rose-300'
                  : 'border-slate-800/80 bg-slate-950/75 text-slate-200'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  zenTimer.isOvertime
                    ? 'bg-rose-400'
                    : isTimerRunning
                      ? 'bg-sky-400'
                      : 'bg-slate-600'
                }`}
              />
              <span
                id="active-countdown-display"
                dir="ltr"
                className="font-mono-tabular text-base font-bold tracking-tight"
              >
                {zenTimer.text}
              </span>
            </button>
          )}

          {/* Discreet positive +1 toast when sidebar is hidden/mini or in Zen Mode */}
          {showFloatingPointToast && (
            <div
              id="floating-point-toast"
              aria-live="polite"
              className="pointer-events-none absolute bottom-4 left-4 z-35 rounded-full border border-emerald-400/45 bg-emerald-500/20 px-3 py-1 text-xs font-extrabold text-emerald-200 shadow-lg backdrop-blur-xs animate-bounce"
            >
              +1 · {activeClassPoints.className} ({activeClassPoints.dailyPoints}/{activeClassPoints.rewardGoal})
            </div>
          )}
        </div>
      </SafeAreaFrame>

      {/* Teacher-Only Translucent HUD (visible ONLY while holding KeyH) */}
      <TeacherHudOverlay
        isVisible={isTeacherHudVisible}
        activeBlock={activeBlock}
        nextBlock={activeLesson.blocks[safeBlockIndex + 1]}
      />

      {/* Full-Viewport Pure Blackout Mode (#000000) */}
      {displayMode === 'blackout' && (
        <div
          id="blackout-overlay"
          role="dialog"
          aria-label="מצב החשכה מלאה"
          className="fixed inset-0 z-50 bg-black cursor-pointer"
          onClick={handleToggleBlackout}
        >
          <button
            id="btn-exit-blackout"
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              handleToggleBlackout()
            }}
            className="fixed bottom-3 left-3 rounded-full border border-slate-800/80 bg-black px-3 py-1 text-[11px] font-medium text-slate-600 opacity-20 hover:opacity-95 hover:text-slate-200 hover:border-slate-600 transition-opacity"
          >
            החשכה · B / Esc לחזרה
          </button>
        </div>
      )}

      {/* Modals */}
      <LessonSetupModal
        isOpen={isLessonSetupOpen}
        activeLesson={activeLesson}
        templates={lessonTemplates}
        onLoadTemplate={handleLoadTemplate}
        onSaveTemplate={handleSaveTemplate}
        onDeleteTemplate={handleDeleteTemplate}
        onSaveCurrentAsTemplate={handleSaveCurrentAsTemplate}
        onResetTemplates={handleResetTemplates}
        onImportLesson={handleImportLesson}
        onClose={() => setIsLessonSetupOpen(false)}
      />

      <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />

      {isEditorOpen && (
        <LessonEditorModal
          key={activeLesson.id}
          isOpen={isEditorOpen}
          lesson={activeLesson}
          onSaveLesson={handleSaveLesson}
          onCreateNewLesson={handleCreateNewLesson}
          onResetDefaultLessons={handleResetDefaultLessons}
          onClose={() => setIsEditorOpen(false)}
        />
      )}
    </>
  )
}

export default App
