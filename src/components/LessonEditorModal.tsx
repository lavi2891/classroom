import { ArrowDown, ArrowUp, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react'
import React, { useState } from 'react'
import type { AnchorAccent, BlockTag, CognitiveAnchor, Lesson, LessonBlock } from '../types/classroom'
import { MathContent } from './MathContent'

interface LessonEditorModalProps {
  isOpen: boolean
  lesson: Lesson
  onSaveLesson: (updated: Lesson) => void
  onCreateNewLesson: () => void
  onResetDefaultLessons: () => void
  onClose: () => void
}

const BLOCK_TAGS: BlockTag[] = ['פתיחה', 'הקניה', 'נוסחה', 'דוגמה', 'תרגול', 'סיכום']
const ANCHOR_ACCENTS: { value: AnchorAccent; label: string }[] = [
  { value: 'sky', label: 'כחול-תכלת' },
  { value: 'amber', label: 'צהוב-ענבר' },
  { value: 'emerald', label: 'ירוק' },
  { value: 'slate', label: 'אפור ניטרלי' },
]

export const LessonEditorModal: React.FC<LessonEditorModalProps> = ({
  isOpen,
  lesson,
  onSaveLesson,
  onCreateNewLesson,
  onResetDefaultLessons,
  onClose,
}) => {
  const [draft, setDraft] = useState<Lesson>(() => structuredClone(lesson))
  const [activeTab, setActiveTab] = useState<'blocks' | 'anchors' | 'extras'>('blocks')
  const [selectedBlockId, setSelectedBlockId] = useState<string>(lesson.blocks[0]?.id ?? '')

  if (!isOpen) return null

  const selectedBlock =
    draft.blocks.find((b) => b.id === selectedBlockId) ?? draft.blocks[0] ?? null

  const updateBlock = (id: string, patch: Partial<LessonBlock>) => {
    setDraft((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }))
  }

  const addBlock = () => {
    const newBlock: LessonBlock = {
      id: `block-${Date.now()}`,
      title: 'מקטע חדש',
      minutes: 5,
      tag: 'הקניה',
      content: 'הזינו כאן את תוכן המקטע. ניתן לשלב נוסחאות כמו $y = mx + b$ או נוסחה ממורכזת:\n\n$$m = \\frac{y_2 - y_1}{x_2 - x_1}$$',
    }
    setDraft((prev) => ({ ...prev, blocks: [...prev.blocks, newBlock] }))
    setSelectedBlockId(newBlock.id)
  }

  const deleteBlock = (id: string) => {
    if (draft.blocks.length <= 1) return
    const nextBlocks = draft.blocks.filter((b) => b.id !== id)
    setDraft((prev) => ({ ...prev, blocks: nextBlocks }))
    if (selectedBlockId === id) {
      setSelectedBlockId(nextBlocks[0]?.id ?? '')
    }
  }

  const moveBlock = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= draft.blocks.length) return
    const copy = [...draft.blocks]
    const [item] = copy.splice(index, 1)
    copy.splice(target, 0, item)
    setDraft((prev) => ({ ...prev, blocks: copy }))
  }

  const addAnchor = () => {
    const newAnchor: CognitiveAnchor = {
      id: `anchor-${Date.now()}`,
      title: 'נוסחה / חוק חדש',
      accent: 'sky',
      content: '$$a^2 + b^2 = c^2$$',
    }
    setDraft((prev) => ({ ...prev, anchors: [...prev.anchors, newAnchor] }))
  }

  const updateAnchor = (id: string, patch: Partial<CognitiveAnchor>) => {
    setDraft((prev) => ({
      ...prev,
      anchors: prev.anchors.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }))
  }

  const deleteAnchor = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      anchors: prev.anchors.filter((a) => a.id !== id),
    }))
  }

  const handleSave = () => {
    onSaveLesson(draft)
    onClose()
  }

  return (
    <div
      id="lesson-editor-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-[min(88vh,780px)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
            <h2 className="text-base font-extrabold text-white shrink-0">עריכת שיעור</h2>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder="כותרת השיעור"
              className="flex-1 min-w-[200px] rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white focus:border-sky-400 focus:outline-none"
            />
            <input
              type="text"
              value={draft.grade}
              onChange={(e) => setDraft({ ...draft, grade: e.target.value })}
              placeholder="שכבה"
              className="w-24 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm text-slate-200 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCreateNewLesson}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              שיעור חדש
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDefaultLessons()
                onClose()
              }}
              title="שחזר שיעורי ברירת מחדל"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-400 hover:text-amber-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              איפוס
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="shrink-0 flex items-center gap-2 border-b border-slate-800 bg-slate-900/50 px-5 py-2">
          <button
            type="button"
            onClick={() => setActiveTab('blocks')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'blocks'
                ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            מקטעי השיעור ({draft.blocks.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('anchors')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'anchors'
                ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            עוגן קוגניטיבי / נוסחאות ({draft.anchors.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('extras')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'extras'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Desmos וחידת בונוס
          </button>
          <span className="mr-auto text-[11px] text-slate-400 hidden sm:inline">
            תומך ב-LaTeX: <code dir="ltr">$x^2$</code> לנוסחה בשורה ו-<code dir="ltr">$$...$$</code> לנוסחה ממורכזת
          </span>
        </div>

        {/* Tab Body */}
        <div className="flex-1 min-h-0 overflow-hidden">
          {activeTab === 'blocks' ? (
            <div className="flex h-full flex-col md:flex-row">
              {/* Block list sidebar */}
              <div className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-l border-slate-800 overflow-y-auto classroom-scroll p-3 space-y-1.5">
                {draft.blocks.map((block, index) => (
                  <div
                    key={block.id}
                    className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs transition-colors ${
                      selectedBlock?.id === block.id
                        ? 'border-sky-400/60 bg-sky-500/15 text-white'
                        : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedBlockId(block.id)}
                      className="flex-1 text-right min-w-0"
                    >
                      <div className="font-semibold truncate">
                        {index + 1}. {block.title}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {block.tag} · {block.minutes} דק׳
                      </div>
                    </button>
                    <div className="flex flex-col gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveBlock(index, -1)}
                        disabled={index === 0}
                        className="p-0.5 text-slate-400 hover:text-white disabled:opacity-25"
                        title="הזז למעלה"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBlock(index, 1)}
                        disabled={index === draft.blocks.length - 1}
                        className="p-0.5 text-slate-400 hover:text-white disabled:opacity-25"
                        title="הזז למטה"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addBlock}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-700 py-2 text-xs font-semibold text-sky-300 hover:border-sky-400 hover:bg-sky-500/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                  הוסף מקטע
                </button>
              </div>

              {/* Selected Block Editor + Live Preview */}
              {selectedBlock && (
                <div className="flex-1 min-w-0 overflow-y-auto classroom-scroll p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-6">
                      <label className="block text-xs font-semibold text-slate-400 mb-1">
                        כותרת המקטע
                      </label>
                      <input
                        type="text"
                        value={selectedBlock.title}
                        onChange={(e) => updateBlock(selectedBlock.id, { title: e.target.value })}
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-semibold text-slate-400 mb-1">סוג</label>
                      <select
                        value={selectedBlock.tag}
                        onChange={(e) =>
                          updateBlock(selectedBlock.id, { tag: e.target.value as BlockTag })
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
                      >
                        {BLOCK_TAGS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-400 mb-1">דקות</label>
                      <input
                        type="number"
                        min={1}
                        max={90}
                        value={selectedBlock.minutes}
                        onChange={(e) =>
                          updateBlock(selectedBlock.id, {
                            minutes: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm font-mono-tabular text-white focus:border-sky-400 focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-1 flex items-end">
                      <button
                        type="button"
                        onClick={() => deleteBlock(selectedBlock.id)}
                        disabled={draft.blocks.length <= 1}
                        title="מחק מקטע"
                        className="inline-flex h-[38px] w-full items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">
                        תוכן המקטע (Markdown + LaTeX)
                      </label>
                      <textarea
                        rows={11}
                        value={selectedBlock.content}
                        onChange={(e) => updateBlock(selectedBlock.id, { content: e.target.value })}
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-sm leading-relaxed text-slate-100 focus:border-sky-400 focus:outline-none font-sans"
                      />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-400 mb-1">
                        תצוגה מקדימה (KaTeX)
                      </div>
                      <div className="h-[268px] overflow-y-auto classroom-scroll rounded-xl border border-slate-800 bg-[#0a0f17] p-4 text-sm">
                        <MathContent content={selectedBlock.content} />
                      </div>
                    </div>
                  </div>

                  {/* Private Teacher Note (Hold H) */}
                  <div>
                    <label className="block text-xs font-semibold text-amber-300/90 mb-1">
                      הערת מורה פרטית למקטע (מוצגת רק בהחזקת מקש H)
                    </label>
                    <input
                      type="text"
                      value={selectedBlock.teacherNote ?? ''}
                      onChange={(e) =>
                        updateBlock(selectedBlock.id, {
                          teacherNote: e.target.value || undefined,
                        })
                      }
                      placeholder="למשל: תשובות מהירות, מלכודות נפוצות או דגש פדגוגי..."
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-amber-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'anchors' ? (
            <div className="h-full overflow-y-auto classroom-scroll p-4 space-y-3">
              {draft.anchors.map((anchor) => (
                <div
                  key={anchor.id}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5"
                >
                  <div className="lg:col-span-6 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={anchor.title}
                        onChange={(e) => updateAnchor(anchor.id, { title: e.target.value })}
                        placeholder="כותרת נוסחה / כלל"
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-semibold text-white focus:border-amber-400 focus:outline-none"
                      />
                      <select
                        value={anchor.accent}
                        onChange={(e) =>
                          updateAnchor(anchor.id, { accent: e.target.value as AnchorAccent })
                        }
                        className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200 focus:outline-none"
                      >
                        {ANCHOR_ACCENTS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteAnchor(anchor.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-400 hover:bg-rose-500/15"
                        title="מחק עוגן"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={anchor.content}
                      onChange={(e) => updateAnchor(anchor.id, { content: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div className="lg:col-span-6 rounded-lg border border-slate-800 bg-[#0a0f17] p-3 text-sm">
                    <MathContent content={anchor.content} compact />
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addAnchor}
                className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-700 px-4 py-2.5 text-xs font-bold text-amber-300 hover:border-amber-400 hover:bg-amber-400/10"
              >
                <Plus className="h-4 w-4" />
                הוסף נוסחה / כלל לעוגן
              </button>
            </div>
          ) : (
            <div className="h-full overflow-y-auto classroom-scroll p-5 space-y-5">
              {/* Custom Desmos URL for this lesson */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
                <label className="block text-xs font-bold text-emerald-300">
                  קישור Desmos מותאם לשיעור (desmosUrl)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={draft.desmosUrl ?? ''}
                  onChange={(e) => setDraft({ ...draft, desmosUrl: e.target.value })}
                  placeholder="https://www.desmos.com/calculator"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
                <p className="text-[11px] text-slate-400">
                  השאירו ריק לשימוש במחשבון Desmos הרגיל, או הדביקו קישור לגרף מוכן מראש.
                </p>
              </div>

              {/* Lesson Bonus Riddle */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
                <div className="text-xs font-bold text-sky-300">
                  חידת בונוס של השיעור (מוצגת במגירת משחקים ובונוס — G)
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">שאלת החידה (תומך ב-LaTeX)</label>
                  <textarea
                    rows={3}
                    value={draft.bonus?.question ?? ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        bonus: {
                          question: e.target.value,
                          answer: draft.bonus?.answer ?? '',
                          hint: draft.bonus?.hint ?? '',
                        },
                      })
                    }
                    placeholder="הזינו את חידת הבונוס..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">רמז (אופציונלי)</label>
                  <input
                    type="text"
                    value={draft.bonus?.hint ?? ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        bonus: {
                          question: draft.bonus?.question ?? '',
                          answer: draft.bonus?.answer ?? '',
                          hint: e.target.value,
                        },
                      })
                    }
                    placeholder="רמז קצר לכיתה..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">תשובה נסתרת (נחשפת בלחיצה)</label>
                  <textarea
                    rows={2}
                    value={draft.bonus?.answer ?? ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        bonus: {
                          question: draft.bonus?.question ?? '',
                          answer: e.target.value,
                          hint: draft.bonus?.hint ?? '',
                        },
                      })
                    }
                    placeholder="הסבר ותשובה סופית..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between border-t border-slate-800 bg-slate-900/60 px-5 py-3">
          <span className="text-xs text-slate-400">
            השינויים נשמרים מקומית בדפדפן (localStorage) — ללא שרת.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800"
            >
              ביטול
            </button>
            <button
              id="btn-save-lesson-editor"
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-sky-400"
            >
              <Save className="h-4 w-4" />
              שמור שינויים
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
