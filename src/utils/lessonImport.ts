import type {
  AnchorAccent,
  BlockTag,
  BonusRiddle,
  CognitiveAnchor,
  DisplayMode,
  Lesson,
  LessonBlock,
  TimelineRevealMode,
} from '../types/classroom'

const VALID_TAGS: BlockTag[] = ['פתיחה', 'הקניה', 'נוסחה', 'דוגמה', 'תרגול', 'סיכום']
const VALID_MODES: DisplayMode[] = ['content', 'split', 'blackout']
const VALID_ACCENTS: AnchorAccent[] = ['sky', 'amber', 'emerald', 'slate']

export interface LessonImportResult {
  ok: true
  lesson: Lesson
  warnings: string[]
}

export interface LessonImportError {
  ok: false
  error: string
}

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim()
  const fenceMatch = /^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i.exec(trimmed)
  return fenceMatch ? fenceMatch[1].trim() : trimmed
}

function parseBonus(raw: unknown): BonusRiddle | undefined {
  if (!raw) return undefined
  if (typeof raw === 'string' && raw.trim()) {
    return { question: raw.trim(), answer: 'פתרון פתוח לדיון בכיתה.' }
  }
  if (typeof raw === 'object' && raw !== null) {
    const obj = raw as Record<string, unknown>
    const question = typeof obj.question === 'string' ? obj.question.trim() : ''
    const answer = typeof obj.answer === 'string' ? obj.answer.trim() : ''
    const hint = typeof obj.hint === 'string' && obj.hint.trim() ? obj.hint.trim() : undefined
    if (question) {
      return {
        question,
        answer: answer || 'לא הוגדרה תשובה מראש.',
        ...(hint ? { hint } : {}),
      }
    }
  }
  return undefined
}

function parseAnchors(rawAnchor: unknown, rawAnchors: unknown): CognitiveAnchor[] {
  const source = rawAnchors ?? rawAnchor
  if (!source) return []

  if (typeof source === 'string' && source.trim()) {
    return [
      {
        id: `anchor-imp-1`,
        title: 'נוסחאות וכללי מפתח',
        content: source.trim(),
        accent: 'sky',
      },
    ]
  }

  if (Array.isArray(source)) {
    const result: CognitiveAnchor[] = []
    source.forEach((item, idx) => {
      const defaultAccent = VALID_ACCENTS[idx % VALID_ACCENTS.length]
      if (typeof item === 'string' && item.trim()) {
        result.push({
          id: `anchor-imp-${idx + 1}`,
          title: `עוגן ${idx + 1}`,
          content: item.trim(),
          accent: defaultAccent,
        })
      } else if (typeof item === 'object' && item !== null) {
        const obj = item as Record<string, unknown>
        const content =
          typeof obj.content === 'string'
            ? obj.content.trim()
            : typeof obj.formula === 'string'
              ? obj.formula.trim()
              : ''
        const title =
          typeof obj.title === 'string' && obj.title.trim()
            ? obj.title.trim()
            : `עוגן ${idx + 1}`
        const accent =
          typeof obj.accent === 'string' && VALID_ACCENTS.includes(obj.accent as AnchorAccent)
            ? (obj.accent as AnchorAccent)
            : defaultAccent

        if (content || title) {
          result.push({
            id: `anchor-imp-${idx + 1}`,
            title,
            content: content || title,
            accent,
          })
        }
      }
    })
    return result
  }

  return []
}

/**
 * Validates and normalizes pasted Lesson JSON with graceful defaults.
 * Strictly requires only `blocks: [{ title, minutes }]`.
 */
export function parseAndNormalizeLessonJson(
  rawInput: string,
): LessonImportResult | LessonImportError {
  const cleaned = stripCodeFences(rawInput)
  if (!cleaned) {
    return { ok: false, error: 'הדביקו JSON של שיעור כדי לייבא.' }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(cleaned)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'שגיאת תחביר'
    return {
      ok: false,
      error: `ה-JSON אינו תקין (${msg}). ודאו שאין פסיקים מיותרים ושלוכסנים ב-LaTeX מוכפלים (למשל \\\\frac).`,
    }
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, error: 'המבנה הראשי חייב להיות אובייקט JSON (המתחיל ב-{ ומסתיים ב-}).' }
  }

  const root = parsed as Record<string, unknown>

  if (!Array.isArray(root.blocks) || root.blocks.length === 0) {
    return {
      ok: false,
      error: 'חסר שדה חובה "blocks" (מערך עם לפחות מקטע אחד הכולל title ו-minutes).',
    }
  }

  const warnings: string[] = []
  const normalizedBlocks: LessonBlock[] = []

  for (let i = 0; i < root.blocks.length; i++) {
    const rawBlock = root.blocks[i]
    if (typeof rawBlock !== 'object' || rawBlock === null) {
      return { ok: false, error: `מקטע מספר ${i + 1} אינו אובייקט תקין.` }
    }
    const b = rawBlock as Record<string, unknown>
    const title = typeof b.title === 'string' ? b.title.trim() : ''
    if (!title) {
      return { ok: false, error: `במקטע מספר ${i + 1} חסרה כותרת חובה ("title").` }
    }

    const rawMinutes = typeof b.minutes === 'number' ? b.minutes : Number(b.minutes)
    if (!Number.isFinite(rawMinutes) || rawMinutes <= 0) {
      return {
        ok: false,
        error: `במקטע "${title}" (מס׳ ${i + 1}) חסר משך זמן חיובי תקין ("minutes").`,
      }
    }

    const tag: BlockTag =
      typeof b.tag === 'string' && VALID_TAGS.includes(b.tag as BlockTag)
        ? (b.tag as BlockTag)
        : i === 0
          ? 'פתיחה'
          : i === root.blocks.length - 1
            ? 'סיכום'
            : 'הקניה'

    const mode: DisplayMode | undefined =
      typeof b.mode === 'string' && VALID_MODES.includes(b.mode as DisplayMode)
        ? (b.mode as DisplayMode)
        : undefined

    const content = typeof b.content === 'string' ? b.content : ''
    const teacherNote =
      typeof b.teacherNote === 'string' && b.teacherNote.trim()
        ? b.teacherNote.trim()
        : undefined
    const bonus = parseBonus(b.bonus)

    normalizedBlocks.push({
      id: `imp-blk-${Date.now()}-${i + 1}`,
      title,
      minutes: Math.max(1, Math.round(rawMinutes)),
      tag,
      content: content || `### ${title}\n\nמקטע ללא תוכן מפורט — ניתן לערוך או להדביק תמונה (Ctrl+V).`,
      ...(mode ? { mode } : {}),
      ...(teacherNote ? { teacherNote } : {}),
      ...(bonus ? { bonus } : {}),
    })
  }

  const title =
    typeof root.title === 'string' && root.title.trim()
      ? root.title.trim()
      : 'שיעור מיובא'
  const grade =
    typeof root.grade === 'string' && root.grade.trim()
      ? root.grade.trim()
      : typeof root.className === 'string' && root.className.trim()
        ? root.className.trim()
        : 'כיתה ח׳'
  const subject =
    typeof root.subject === 'string' && root.subject.trim()
      ? root.subject.trim()
      : 'מתמטיקה'
  const className =
    typeof root.className === 'string' && root.className.trim()
      ? root.className.trim()
      : undefined

  let revealMode: TimelineRevealMode | undefined
  if (root.revealMode === 'all' || root.revealMode === 'now-next') {
    revealMode = root.revealMode
  } else if (root.revealMode !== undefined) {
    warnings.push('שדה revealMode לא זוהה — נעשה שימוש בברירת מחדל.')
  }

  let rewardGoal: number | undefined
  if (root.rewardGoal !== undefined) {
    const parsedGoal = Number(root.rewardGoal)
    if (Number.isFinite(parsedGoal) && parsedGoal >= 1) {
      rewardGoal = Math.min(100, Math.round(parsedGoal))
    }
  }

  const desmosUrl =
    typeof root.desmosUrl === 'string' && root.desmosUrl.trim()
      ? root.desmosUrl.trim()
      : undefined

  const anchors = parseAnchors(root.anchor, root.anchors)
  const lessonBonus = parseBonus(root.bonus)

  const lesson: Lesson = {
    id: `lesson-imp-${Date.now()}`,
    title,
    grade,
    subject,
    ...(className ? { className } : {}),
    ...(revealMode ? { revealMode } : {}),
    ...(rewardGoal ? { rewardGoal } : {}),
    ...(desmosUrl ? { desmosUrl } : {}),
    ...(lessonBonus ? { bonus: lessonBonus } : {}),
    blocks: normalizedBlocks,
    anchors,
  }

  return { ok: true, lesson, warnings }
}

export const AI_LESSON_PROMPT_HEBREW = `אתה עוזר תכנון שיעורי מתמטיקה למורה בכיתה, עבור אפליקציית הקרנה על לוח פיזי (RTL בעברית עם KaTeX).
אנא בנה עבורי מערך שיעור והחזר **אך ורק JSON תקין** (ללא טקסט הסבר לפני או אחרי) לפי הסכמה המדויקת הבאה:

{
  "title": "כותרת השיעור בעברית",
  "grade": "כיתה ח׳",
  "className": "כיתה ח׳1",
  "revealMode": "all",
  "rewardGoal": 10,
  "desmosUrl": "https://www.desmos.com/calculator",
  "anchor": [
    {
      "title": "כותרת נוסחה / כלל מפתח",
      "accent": "sky",
      "content": "$$y = mx + b$$\\nהסבר קצר בשורה אחת"
    }
  ],
  "bonus": {
    "question": "חידת בונוס קצרה עם LaTeX כמו $m = 3$",
    "hint": "רמז קצר לכיתה",
    "answer": "הסבר ותשובה סופית"
  },
  "blocks": [
    {
      "title": "כותרת המקטע",
      "minutes": 5,
      "tag": "פתיחה",
      "mode": "content",
      "content": "תוכן המקטע. תומך ב-Markdown בסיסי (### כותרת, - רשימה, 1. שלבים, > הערה מודגשת) וב-LaTeX: $x^2$ בתוך שורה ו-$$\\\\frac{y_2-y_1}{x_2-x_1}$$ בנוסחה ממורכזת.",
      "teacherNote": "הערה פרטית למורה בלבד (מוצגת רק בלחיצה ממושכת על H) — למשל תשובות סופיות או דגש פדגוגי."
    }
  ]
}

כללים חשובים:
1. שדות חובה יחידים הם "blocks" עם "title" ו-"minutes" (מספר חיובי) בכל מקטע. כל שאר השדות אופציונליים.
2. ערכי "tag" מותרים: "פתיחה", "הקניה", "נוסחה", "דוגמה", "תרגול", "סיכום".
3. ערכי "mode" מותרים: "content" (מסך מלא) או "split" (פיצול לוח שחור לכתיבה בטוש — מומלץ למקטעי דוגמה פתורה!).
4. ערכי "revealMode": "all" (הכל) או "now-next" (עכשיו + הבא).
5. ערכי "accent" ב-anchor: "sky", "amber", "emerald", "slate".
6. הקפד להכפיל לוכסנים בתוך מחרוזות JSON עבור LaTeX (למשל "\\\\frac{a}{b}", "\\\\sqrt{x}", "\\\\cdot").

נושא השיעור שברצוני לתכנן: [כתבו כאן את נושא השיעור, שכבת הגיל ומשך הזמן בדקות]`

export const SAMPLE_IMPORT_JSON = `{
  "title": "משפט פיתגורס — היכרות ויישומים",
  "className": "כיתה ח׳2",
  "revealMode": "now-next",
  "rewardGoal": 12,
  "desmosUrl": "https://www.desmos.com/calculator",
  "anchor": [
    {
      "title": "משפט פיתגורס",
      "accent": "amber",
      "content": "$$a^2 + b^2 = c^2$$\\n$a, b$ — ניצבים · $c$ — היתר (מול הזווית הישרה)"
    },
    {
      "title": "שלשות פיתגוריות נפוצות",
      "accent": "emerald",
      "content": "- $(3, 4, 5)$\\n- $(5, 12, 13)$\\n- $(6, 8, 10)$"
    }
  ],
  "bonus": {
    "question": "אורכי ניצבי משולש ישר-זווית הם $6$ ס״מ ו-$8$ ס״מ. מהו אורך הגובה ליתר?",
    "hint": "חשבו את שטח המשולש בשתי דרכים שונות!",
    "answer": "היתר הוא $c = 10$. השטח הוא $\\\\frac{6 \\\\cdot 8}{2} = 24$, לכן $\\\\frac{10 \\\\cdot h}{2} = 24 \\\\implies h = 4.8$ ס״מ."
  },
  "blocks": [
    {
      "title": "פתיחה: סולם מול קיר",
      "minutes": 5,
      "tag": "פתיחה",
      "mode": "content",
      "content": "סולם נשען על קיר בגובה $4$ מטר ובמרחק $3$ מטר מבסיס הקיר. מהו אורך הסולם?",
      "teacherNote": "תשובה: 5 מטר. לתת לתלמידים לנחש קודם לפני חשיפת הנוסחה."
    },
    {
      "title": "דוגמה פתורה: מציאת יתר וניצב",
      "minutes": 10,
      "tag": "דוגמה",
      "mode": "split",
      "content": "1. נתון משולש ישר-זווית עם ניצבים $5$ ו-$12$. מצאו את היתר $c$.\\n2. נתון יתר $10$ וניצב $6$. מצאו את הניצב השני.",
      "teacherNote": "תשובות: (1) c=13, (2) b=8. דגש על חיסור כשמחפשים ניצב!"
    },
    {
      "title": "תרגול כיתתי וסיכום",
      "minutes": 15,
      "tag": "תרגול",
      "mode": "content",
      "content": "פתרו במחברת ומצאו את הצלע החסרה בכל משולש ישר-זווית:\\n1. $a = 9, b = 12$\\n2. $a = 8, c = 17$",
      "teacherNote": "תשובות מהירות לבדיקה: (1) c=15, (2) b=15."
    }
  ]
}`
