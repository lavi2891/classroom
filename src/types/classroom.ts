export type MarginUnit = '%' | 'px'

export interface SafeAreaMargins {
  top: number
  bottom: number
  left: number
  right: number
  unit: MarginUnit
}

export interface CalibrationPreset {
  id: string
  name: string
  margins: SafeAreaMargins
}

export type DisplayMode = 'content' | 'split' | 'blackout'

export type TimelineRevealMode = 'all' | 'now-next'

export type SplitBlackSide = 'left' | 'right'

export type RightSidebarDensity = 'full' | 'mini' | 'hidden'

export interface UiDensityPreferences {
  isZenMode: boolean
  rightSidebarDensity: RightSidebarDensity
  isAnchorOpen: boolean
}

export type BlockTag = 'פתיחה' | 'הקניה' | 'נוסחה' | 'דוגמה' | 'תרגול' | 'סיכום'

export interface BonusRiddle {
  question: string
  answer: string
  hint?: string
}

export interface LessonBlock {
  id: string
  title: string
  minutes: number
  tag: BlockTag
  content: string
  mode?: DisplayMode
  teacherNote?: string
  bonus?: BonusRiddle
}

export type AnchorAccent = 'sky' | 'amber' | 'emerald' | 'slate'

export interface CognitiveAnchor {
  id: string
  title: string
  content: string
  accent: AnchorAccent
}

export interface Lesson {
  id: string
  title: string
  grade: string
  subject: string
  className?: string
  revealMode?: TimelineRevealMode
  rewardGoal?: number
  desmosUrl?: string
  bonus?: BonusRiddle
  blocks: LessonBlock[]
  anchors: CognitiveAnchor[]
}

export interface LessonTemplate {
  id: string
  name: string
  description: string
  lesson: Omit<Lesson, 'id'>
}

export type StageMedia =
  | {
      type: 'image'
      url: string
      name: string
    }
  | {
      type: 'pdf'
      data: Uint8Array
      name: string
      page: number
    }

export type DrawingTool = 'pen' | 'highlighter'

export interface PenColorPreset {
  digit: 1 | 2 | 3 | 4
  name: string
  hex: string
}

export const PEN_COLORS: PenColorPreset[] = [
  { digit: 1, name: 'צהוב', hex: '#facc15' },
  { digit: 2, name: 'תכלת', hex: '#38bdf8' },
  { digit: 3, name: 'אדום-ורוד', hex: '#fb7185' },
  { digit: 4, name: 'לבן', hex: '#ffffff' },
]

export const HIGHLIGHTER_COLOR = '#fde047'

export interface StrokePoint {
  x: number
  y: number
}

export interface DrawingStroke {
  id: string
  tool: DrawingTool
  color: string
  /** Relative stroke width normalized to a 1000px reference width */
  baseWidth: number
  opacity: number
  points: StrokePoint[]
}

export interface IntermediateResult {
  id: string
  text: string
}

export interface ClassPointsRecord {
  className: string
  dailyPoints: number
  dailyDate: string // YYYY-MM-DD so daily points auto-reset cleanly on a new day
  rewardGoal: number
  cumulativePoints: number
}

export interface LocalGameConfig {
  id: string
  title: string
  description: string
  /** Path relative to public/, e.g. "/games/slope-sprint.html" */
  path: string
  durationLabel?: string
}
