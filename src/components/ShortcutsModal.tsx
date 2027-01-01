import { Keyboard, X } from 'lucide-react'
import React from 'react'

interface ShortcutsModalProps {
  isOpen: boolean
  onClose: () => void
}

const SHORTCUT_ITEMS = [
  { keyLabel: 'Space', code: 'Space', hebrewHint: 'רווח', desc: 'הפעל / השהה טיימר מקטע' },
  { keyLabel: 'PgDn / PgUp', code: 'PageDown / PageUp', hebrewHint: 'מעבר מקטע', desc: 'מעבר למקטע הבא / הקודם' },
  { keyLabel: '+ / -', code: 'Equal / Minus', hebrewHint: '= / -', desc: 'הוספה / הפחתה של דקה אחת לטיימר' },
  { keyLabel: 'B', code: 'KeyB', hebrewHint: 'נ', desc: 'החשכת מסך מלאה (#000000)' },
  { keyLabel: 'S', code: 'KeyS', hebrewHint: 'ד', desc: 'מצב פיצול לוח שחור לכתיבה' },
  { keyLabel: 'Q', code: 'KeyQ', hebrewHint: '/', desc: 'הצצה מלאה בשאלה (מתוך מצב פיצול)' },
  { keyLabel: 'W', code: 'KeyW', hebrewHint: '׳', desc: 'הפעלה / כיבוי של שכבת ציור על המסך' },
  { keyLabel: '1 – 4', code: 'Digit1-4', hebrewHint: 'צבעי עט', desc: 'בחירת 4 צבעי עט (צהוב, תכלת, אדום, לבן)' },
  { keyLabel: '5', code: 'Digit5', hebrewHint: 'מרקר', desc: 'בחירת מרקר שקוף להדגשה' },
  { keyLabel: 'Ctrl + Z', code: 'Ctrl+KeyZ', hebrewHint: 'ביטול', desc: 'ביטול קו הציור האחרון' },
  { keyLabel: 'Shift + C', code: 'Shift+KeyC', hebrewHint: 'ניקוי', desc: 'ניקוי כל הציורים (משאיר תמונה / PDF)' },
  { keyLabel: 'Ctrl + V', code: 'Paste', hebrewHint: 'הדבקה', desc: 'הדבקת תמונה מהלוח ישירות לבמה המרכזית' },
  { keyLabel: 'D', code: 'KeyD', hebrewHint: 'ג', desc: 'פתיחה / מזעור Desmos (שומר גרפים ברקע)' },
  { keyLabel: 'P / Shift+P', code: 'KeyP', hebrewHint: 'פ', desc: 'הוספת נקודה לכיתה (+1) / הפחתה שקטה (-1)' },
  { keyLabel: 'G', code: 'KeyG', hebrewHint: 'ע', desc: 'פתיחה / סגירה של משחקים וחידות בונוס' },
  { keyLabel: 'Z', code: 'KeyZ', hebrewHint: 'ז', desc: 'מצב זן מינימלי (תוכן + טיימר עדין בלבד)' },
  { keyLabel: 'R', code: 'KeyR', hebrewHint: 'ר', desc: 'מצב סרגל ימני: מלא ← מצומצם ← מוסתר' },
  { keyLabel: 'I', code: 'KeyI', hebrewHint: 'ן', desc: 'פתיחה / הוספה בסרגל תוצאות ביניים' },
  { keyLabel: 'A', code: 'KeyA', hebrewHint: 'ש', desc: 'הצג / הסתר עוגן נוסחאות משמאל' },
  { keyLabel: 'T', code: 'KeyT', hebrewHint: 'א', desc: 'החלף תצוגת ציר זמן (הכל / עכשיו + הבא)' },
  { keyLabel: 'H (החזקה)', code: 'KeyH', hebrewHint: 'י', desc: 'הצצה פרטית בהערת המורה (Teacher HUD) — נעלמת בשחרור' },
  { keyLabel: '? (Shift + /)', code: 'Shift+Slash', hebrewHint: '?', desc: 'פתיחה / סגירה של חלון קיצורי המקלדת' },
  { keyLabel: 'F', code: 'KeyF', hebrewHint: 'כ', desc: 'כניסה / יציאה ממסך מלא' },
  { keyLabel: 'Esc', code: 'Escape', hebrewHint: 'Esc', desc: 'חזרה לתצוגה רגילה וסגירת חלונות' },
]

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null

  return (
    <div
      id="shortcuts-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-700 bg-slate-950 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300">
              <Keyboard className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">קיצורי מקלדת מהירים</h2>
              <p className="text-xs text-slate-400">
                מבוסס מיקום מקש פיזי (<code dir="ltr">event.code</code>) — עובד גם כשהמקלדת בעברית!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="סגור"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="mt-3 flex-1 overflow-y-auto classroom-scroll divide-y divide-slate-800/80 pl-1">
          {SHORTCUT_ITEMS.map((item) => (
            <div key={item.code} className="flex items-center justify-between gap-3 py-2">
              <span className="text-sm text-slate-200">{item.desc}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[11px] text-slate-500">({item.hebrewHint})</span>
                <kbd
                  dir="ltr"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-xs font-mono-tabular font-bold text-sky-300"
                >
                  {item.keyLabel}
                </kbd>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-3 shrink-0 rounded-xl bg-slate-900/90 border border-slate-800 px-3.5 py-2 text-xs text-slate-400">
          קיצורים אלה מושבתים אוטומטית כאשר הסמן נמצא בשדה הקלדה (עריכת שיעור, תוצאות ביניים, שעת צלצול או שם כיתה).
        </p>
      </div>
    </div>
  )
}
