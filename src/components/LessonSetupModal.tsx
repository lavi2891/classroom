import {
  AlertCircle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileJson,
  LayoutTemplate,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import React, { useMemo, useState } from 'react'
import type { DisplayMode, Lesson, LessonBlock, LessonTemplate } from '../types/classroom'
import {
  AI_LESSON_PROMPT_HEBREW,
  parseAndNormalizeLessonJson,
  SAMPLE_IMPORT_JSON,
} from '../utils/lessonImport'

interface LessonSetupModalProps {
  isOpen: boolean
  activeLesson: Lesson
  templates: LessonTemplate[]
  onLoadTemplate: (template: LessonTemplate) => void
  onSaveTemplate: (template: LessonTemplate) => void
  onDeleteTemplate: (id: string) => void
  onSaveCurrentAsTemplate: (name: string) => void
  onResetTemplates: () => void
  onImportLesson: (lesson: Lesson) => void
  onClose: () => void
}

type SetupTab = 'templates' | 'json'

export const LessonSetupModal: React.FC<LessonSetupModalProps> = ({
  isOpen,
  activeLesson,
  templates,
  onLoadTemplate,
  onSaveTemplate,
  onDeleteTemplate,
  onSaveCurrentAsTemplate,
  onResetTemplates,
  onImportLesson,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<SetupTab>('templates')

  // Template editing / saving state
  const [editingTemplate, setEditingTemplate] = useState<LessonTemplate | null>(null)
  const [saveCurrentName, setSaveCurrentName] = useState('')
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  // JSON import & AI prompt state
  const [jsonText, setJsonText] = useState('')
  const [copiedPrompt, setCopiedPrompt] = useState(false)
  const [showPromptPreview, setShowPromptPreview] = useState(false)

  const parsedPreview = useMemo(() => {
    if (!jsonText.trim()) return null
    return parseAndNormalizeLessonJson(jsonText)
  }, [jsonText])

  if (!isOpen) return null

  const flashNotice = (msg: string) => {
    setSavedNotice(msg)
    window.setTimeout(() => setSavedNotice(null), 2400)
  }

  const handleCopyAiPrompt = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(AI_LESSON_PROMPT_HEBREW)
      } else {
        throw new Error('clipboard unavailable')
      }
    } catch {
      const ta = document.createElement('textarea')
      ta.value = AI_LESSON_PROMPT_HEBREW
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopiedPrompt(true)
    window.setTimeout(() => setCopiedPrompt(false), 2500)
  }

  const handleImportSubmit = () => {
    const result = parseAndNormalizeLessonJson(jsonText)
    if (!result.ok) return
    onImportLesson(result.lesson)
    setJsonText('')
    onClose()
  }

  const handleSaveCurrent = (e: React.FormEvent) => {
    e.preventDefault()
    const name = saveCurrentName.trim()
    if (!name) return
    onSaveCurrentAsTemplate(name)
    setSaveCurrentName('')
    flashNotice(`התבנית "${name}" נשמרה`)
  }

  const updateEditingBlock = (index: number, patch: Partial<LessonBlock>) => {
    if (!editingTemplate) return
    setEditingTemplate({
      ...editingTemplate,
      lesson: {
        ...editingTemplate.lesson,
        blocks: editingTemplate.lesson.blocks.map((b, i) => (i === index ? { ...b, ...patch } : b)),
      },
    })
  }

  const addEditingBlock = () => {
    if (!editingTemplate) return
    const nextBlock: LessonBlock = {
      id: `tpl-blk-${Date.now()}`,
      title: 'מקטע חדש',
      minutes: 5,
      tag: 'הקניה',
      mode: 'content',
      content: 'תוכן המקטע...',
    }
    setEditingTemplate({
      ...editingTemplate,
      lesson: {
        ...editingTemplate.lesson,
        blocks: [...editingTemplate.lesson.blocks, nextBlock],
      },
    })
  }

  const deleteEditingBlock = (index: number) => {
    if (!editingTemplate || editingTemplate.lesson.blocks.length <= 1) return
    setEditingTemplate({
      ...editingTemplate,
      lesson: {
        ...editingTemplate.lesson,
        blocks: editingTemplate.lesson.blocks.filter((_, i) => i !== index),
      },
    })
  }

  return (
    <div
      id="lesson-setup-modal"
      role="dialog"
      aria-label="הקמת שיעור מהירה, תבניות וייבוא JSON"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        dir="rtl"
        className="flex h-[min(88vh,760px)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-300">
              <LayoutTemplate className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">טעינת שיעור, תבניות וייבוא AI</h2>
              <p className="text-xs text-slate-400">
                בחרו תבנית מוכנה בקליק או ייבאו מערך שיעור מ-JSON שנוצר בעזרת AI
              </p>
            </div>
          </div>

          <button
            id="btn-close-lesson-setup"
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="סגור"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/50 px-5 py-2">
          <div className="flex items-center gap-2">
            <button
              id="tab-setup-templates"
              type="button"
              onClick={() => {
                setActiveTab('templates')
                setEditingTemplate(null)
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                activeTab === 'templates'
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutTemplate className="h-3.5 w-3.5" />
              <span>תבניות מהירות ({templates.length})</span>
            </button>

            <button
              id="tab-setup-json"
              type="button"
              onClick={() => setActiveTab('json')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                activeTab === 'json'
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileJson className="h-3.5 w-3.5" />
              <span>ייבוא JSON / פרומפט AI</span>
            </button>
          </div>

          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              {savedNotice}
            </span>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto classroom-scroll p-5">
          {activeTab === 'templates' ? (
            editingTemplate ? (
              /* Inline Template Editor */
              <div id="template-editor-view" className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-white">
                    עריכת תבנית: {editingTemplate.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingTemplate(null)}
                    className="rounded-lg border border-slate-700 px-3 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                  >
                    ביטול
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">שם התבנית</label>
                    <input
                      type="text"
                      value={editingTemplate.name}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, name: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-bold text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-slate-400 mb-1">תיאור קצר</label>
                    <input
                      type="text"
                      value={editingTemplate.description}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, description: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300">
                      מקטעי התבנית ({editingTemplate.lesson.blocks.length})
                    </span>
                    <button
                      type="button"
                      onClick={addEditingBlock}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-bold text-sky-300 hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      הוסף מקטע
                    </button>
                  </div>

                  {editingTemplate.lesson.blocks.map((blk, idx) => (
                    <div
                      key={blk.id}
                      className="grid grid-cols-12 gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 items-center"
                    >
                      <input
                        type="text"
                        value={blk.title}
                        onChange={(e) => updateEditingBlock(idx, { title: e.target.value })}
                        className="col-span-6 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-white focus:border-sky-400 focus:outline-none"
                      />
                      <input
                        type="number"
                        min={1}
                        max={90}
                        value={blk.minutes}
                        onChange={(e) =>
                          updateEditingBlock(idx, {
                            minutes: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-center text-xs font-mono-tabular text-sky-300 focus:border-sky-400 focus:outline-none"
                        title="דקות"
                      />
                      <select
                        value={blk.mode ?? 'content'}
                        onChange={(e) =>
                          updateEditingBlock(idx, { mode: e.target.value as DisplayMode })
                        }
                        className="col-span-3 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200 focus:outline-none"
                      >
                        <option value="content">תוכן מלא</option>
                        <option value="split">פיצול לוח</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteEditingBlock(idx)}
                        disabled={editingTemplate.lesson.blocks.length <= 1}
                        className="col-span-1 inline-flex h-8 items-center justify-center rounded-lg text-rose-400 hover:bg-rose-500/15 disabled:opacity-30"
                        title="מחק מקטע"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditingTemplate(null)}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-slate-800"
                  >
                    ביטול
                  </button>
                  <button
                    id="btn-save-template-edit"
                    type="button"
                    onClick={() => {
                      onSaveTemplate(editingTemplate)
                      flashNotice(`התבנית "${editingTemplate.name}" עודכנה`)
                      setEditingTemplate(null)
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-sky-400"
                  >
                    <Save className="h-3.5 w-3.5" />
                    שמור תבנית
                  </button>
                </div>
              </div>
            ) : (
              /* Templates Grid + Save Current as Template */
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {templates.map((tpl) => {
                    const totalMin = tpl.lesson.blocks.reduce((sum, b) => sum + b.minutes, 0)
                    return (
                      <div
                        key={tpl.id}
                        className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-4 hover:border-sky-400/50 transition-colors"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-base font-extrabold text-white">{tpl.name}</h3>
                            <span className="inline-flex items-center gap-1 rounded-md bg-slate-950 border border-slate-800 px-2 py-0.5 text-[11px] font-mono-tabular text-sky-300 shrink-0">
                              <Clock className="h-3 w-3" />
                              {totalMin}׳
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                            {tpl.description}
                          </p>

                          <ul className="mt-3 space-y-1 border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-300">
                            {tpl.lesson.blocks.slice(0, 5).map((b, i) => (
                              <li key={b.id} className="flex items-center justify-between gap-2">
                                <span className="truncate">
                                  {i + 1}. {b.title}
                                </span>
                                <span className="font-mono-tabular text-slate-500 shrink-0">
                                  {b.minutes}׳
                                </span>
                              </li>
                            ))}
                            {tpl.lesson.blocks.length > 5 && (
                              <li className="text-slate-500">
                                + עוד {tpl.lesson.blocks.length - 5} מקטעים...
                              </li>
                            )}
                          </ul>
                        </div>

                        <div className="mt-4 flex items-center gap-1.5 pt-2">
                          <button
                            id={`btn-load-template-${tpl.id}`}
                            type="button"
                            onClick={() => {
                              onLoadTemplate(tpl)
                              onClose()
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-sky-400 transition-colors"
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>טען תבנית</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingTemplate(structuredClone(tpl))}
                            title="ערוך תבנית"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800 hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>

                          {templates.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeleteTemplate(tpl.id)}
                              title="מחק תבנית"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-slate-500 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Save current lesson as a reusable template */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 flex flex-wrap items-center justify-between gap-3">
                  <form
                    onSubmit={handleSaveCurrent}
                    className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]"
                  >
                    <BookmarkPlus className="h-4 w-4 text-sky-400 shrink-0" />
                    <input
                      id="input-save-current-template"
                      type="text"
                      value={saveCurrentName}
                      onChange={(e) => setSaveCurrentName(e.target.value)}
                      placeholder={`שמור את "${activeLesson.title}" כתבנית חדשה...`}
                      className="flex-1 min-w-[200px] rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                    />
                    <button
                      id="btn-save-current-template"
                      type="submit"
                      disabled={!saveCurrentName.trim()}
                      className="rounded-xl bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-sky-300 hover:bg-slate-700 disabled:opacity-40"
                    >
                      שמור כתבנית
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={() => {
                      onResetTemplates()
                      flashNotice('תבניות ברירת המחדל שוחזרו')
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-800 px-3 py-1.5 text-xs text-slate-400 hover:text-amber-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    שחזר 3 תבניות ברירת מחדל
                  </button>
                </div>
              </div>
            )
          ) : (
            /* TAB 2: JSON Import + Copy AI Prompt */
            <div id="json-import-panel" className="space-y-4">
              {/* Copy AI Prompt Banner */}
              <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-200">
                    <Sparkles className="h-4 w-4 text-emerald-300" />
                    <span>הכנת שיעור ב-30 שניות בעזרת AI</span>
                  </div>
                  <p className="text-xs text-emerald-100/80">
                    העתיקו את הפרומפט המוכן, הדביקו ב-ChatGPT / Gemini / Claude עם נושא השיעור, והדביקו כאן את ה-JSON שהתקבל.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowPromptPreview((v) => !v)}
                    className="rounded-xl border border-emerald-400/35 bg-slate-950/70 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-slate-900"
                  >
                    {showPromptPreview ? 'הסתר פרומפט' : 'צפה בפרומפט'}
                  </button>

                  <button
                    id="btn-copy-ai-prompt"
                    type="button"
                    onClick={handleCopyAiPrompt}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-300 transition-colors"
                  >
                    {copiedPrompt ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>הפרומפט הועתק!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>העתק פרומפט ל-AI</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {showPromptPreview && (
                <pre
                  dir="rtl"
                  className="max-h-48 overflow-y-auto classroom-scroll whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 text-xs text-slate-300 leading-relaxed"
                >
                  {AI_LESSON_PROMPT_HEBREW}
                </pre>
              )}

              {/* JSON Textarea */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="textarea-lesson-json" className="text-xs font-bold text-slate-200">
                    הדביקו כאן JSON של שיעור (נדרש רק <code dir="ltr">blocks: [{'{ title, minutes }'}]</code>)
                  </label>
                  <button
                    id="btn-load-sample-json"
                    type="button"
                    onClick={() => setJsonText(SAMPLE_IMPORT_JSON)}
                    className="text-xs font-semibold text-sky-400 hover:text-sky-300"
                  >
                    מלא דוגמת JSON (פיתגורס)
                  </button>
                </div>

                <textarea
                  id="textarea-lesson-json"
                  dir="ltr"
                  rows={11}
                  value={jsonText}
                  onChange={(e) => setJsonText(e.target.value)}
                  placeholder={`{\n  "title": "שיעור מתמטיקה",\n  "blocks": [\n    { "title": "פתיחה", "minutes": 5 },\n    { "title": "תרגול", "minutes": 15 }\n  ]\n}`}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/90 p-3 font-mono-tabular text-xs leading-relaxed text-slate-100 placeholder:text-slate-600 focus:border-emerald-400 focus:outline-none"
                />
              </div>

              {/* Validation Feedback & Parsed Preview */}
              {parsedPreview &&
                (parsedPreview.ok ? (
                  <div
                    id="json-validation-success"
                    className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-100 space-y-1.5"
                  >
                    <div className="flex items-center gap-2 font-bold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>
                        JSON תקין! מוכן לייבוא: &quot;{parsedPreview.lesson.title}&quot; (
                        {parsedPreview.lesson.blocks.length} מקטעים ·{' '}
                        {parsedPreview.lesson.blocks.reduce((s, b) => s + b.minutes, 0)} דק׳)
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 text-[11px] text-emerald-200/85">
                      {parsedPreview.lesson.className && (
                        <span className="rounded bg-slate-950/60 px-2 py-0.5">
                          כיתה: {parsedPreview.lesson.className}
                        </span>
                      )}
                      {parsedPreview.lesson.rewardGoal && (
                        <span className="rounded bg-slate-950/60 px-2 py-0.5">
                          יעד נקודות: {parsedPreview.lesson.rewardGoal}
                        </span>
                      )}
                      {parsedPreview.lesson.revealMode && (
                        <span className="rounded bg-slate-950/60 px-2 py-0.5">
                          ציר זמן: {parsedPreview.lesson.revealMode === 'now-next' ? 'עכשיו + הבא' : 'הכל'}
                        </span>
                      )}
                      {parsedPreview.lesson.anchors.length > 0 && (
                        <span className="rounded bg-slate-950/60 px-2 py-0.5">
                          {parsedPreview.lesson.anchors.length} נוסחאות עוגן
                        </span>
                      )}
                      {parsedPreview.lesson.blocks.some((b) => b.teacherNote) && (
                        <span className="rounded bg-slate-950/60 px-2 py-0.5">
                          כולל הערות מורה (H)
                        </span>
                      )}
                      {(parsedPreview.lesson.bonus ||
                        parsedPreview.lesson.blocks.some((b) => b.bonus)) && (
                        <span className="rounded bg-slate-950/60 px-2 py-0.5">כולל חידת בונוס</span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div
                    id="json-validation-error"
                    className="flex items-start gap-2 rounded-xl border border-rose-500/45 bg-rose-950/40 p-3.5 text-xs font-medium text-rose-200"
                  >
                    <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{parsedPreview.error}</span>
                  </div>
                ))}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setJsonText('')}
                  disabled={!jsonText}
                  className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-35"
                >
                  נקה
                </button>
                <button
                  id="btn-import-lesson-json"
                  type="button"
                  disabled={!parsedPreview?.ok}
                  onClick={handleImportSubmit}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-5 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <FileJson className="h-4 w-4" />
                  <span>ייבא וטען שיעור</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
