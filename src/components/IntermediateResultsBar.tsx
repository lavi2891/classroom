import { BookmarkCheck, Check, Plus, Trash2, X } from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import type { IntermediateResult } from '../types/classroom'
import { MathText } from './MathContent'

interface IntermediateResultsBarProps {
  results: IntermediateResult[]
  isExplicitlyOpen: boolean
  focusSignal: number
  onAdd: (text: string) => void
  onUpdate: (id: string, text: string) => void
  onDelete: (id: string) => void
  onClearAll: () => void
  onCloseWhenEmpty: () => void
}

export const IntermediateResultsBar: React.FC<IntermediateResultsBarProps> = ({
  results,
  isExplicitlyOpen,
  focusSignal,
  onAdd,
  onUpdate,
  onDelete,
  onClearAll,
  onCloseWhenEmpty,
}) => {
  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState('')
  const inputRef = useRef<HTMLInputElement | null>(null)

  const shouldRender = results.length > 0 || isExplicitlyOpen

  useEffect(() => {
    if (focusSignal > 0 && shouldRender) {
      inputRef.current?.focus()
    }
  }, [focusSignal, shouldRender])

  if (!shouldRender) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed) return
    onAdd(trimmed)
    setDraft('')
  }

  const startEdit = (item: IntermediateResult) => {
    setEditingId(item.id)
    setEditingText(item.text)
  }

  const commitEdit = () => {
    if (!editingId) return
    const trimmed = editingText.trim()
    if (trimmed) {
      onUpdate(editingId, trimmed)
    } else {
      onDelete(editingId)
    }
    setEditingId(null)
    setEditingText('')
  }

  return (
    <section
      id="intermediate-results-bar"
      aria-label="תוצאות ביניים"
      dir="rtl"
      className="shrink-0 border-t border-slate-800/80 bg-[#0c1420]/95 px-4 py-2"
    >
      <div className="flex flex-wrap items-center gap-2">
        {/* Label */}
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 shrink-0">
          <BookmarkCheck className="h-3.5 w-3.5" />
          <span>תוצאות ביניים:</span>
        </div>

        {/* Saved Result Chips */}
        {results.map((item) =>
          editingId === item.id ? (
            <form
              key={item.id}
              onSubmit={(e) => {
                e.preventDefault()
                commitEdit()
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/70 bg-slate-950 px-2 py-0.5"
            >
              <input
                type="text"
                autoFocus
                value={editingText}
                onChange={(e) => setEditingText(e.target.value)}
                onBlur={commitEdit}
                className="w-32 bg-transparent text-xs font-semibold text-white focus:outline-none"
              />
              <button
                type="submit"
                className="text-emerald-400 hover:text-emerald-300"
                title="שמור"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </form>
          ) : (
            <div
              key={item.id}
              className="group inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 text-xs font-bold text-emerald-100"
            >
              <button
                type="button"
                onClick={() => startEdit(item)}
                title="לחץ לעריכת תוצאת ביניים"
                className="hover:text-white transition-colors"
              >
                <MathText text={item.text} />
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                title="מחק תוצאה"
                className="text-emerald-300/60 hover:text-rose-300 transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ),
        )}

        {/* Quick Add Input */}
        <form
          onSubmit={handleSubmit}
          className="inline-flex items-center gap-1 flex-1 min-w-[175px] max-w-[280px]"
        >
          <input
            ref={inputRef}
            id="input-intermediate-result"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="הוסף תוצאה (למשל: א: m=2)..."
            className="w-full rounded-lg border border-slate-700/80 bg-slate-950/90 px-2.5 py-1 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
          />
          <button
            id="btn-add-intermediate-result"
            type="submit"
            disabled={!draft.trim()}
            title="הוסף תוצאת ביניים (Enter)"
            className="inline-flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-35 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </form>

        {/* Clear All or Close Empty Bar */}
        {results.length > 0 ? (
          <button
            id="btn-clear-intermediate-results"
            type="button"
            onClick={() => {
              onClearAll()
              onCloseWhenEmpty()
            }}
            title="נקה והסתר את סרגל תוצאות הביניים"
            className="mr-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-400 hover:bg-slate-800 hover:text-rose-300 transition-colors"
          >
            <Trash2 className="h-3 w-3" />
            <span className="hidden sm:inline">נקה</span>
          </button>
        ) : (
          <button
            id="btn-hide-empty-results"
            type="button"
            onClick={onCloseWhenEmpty}
            title="הסתר סרגל תוצאות ביניים"
            className="mr-auto inline-flex h-6.5 w-6.5 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-800 hover:text-slate-200 transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </section>
  )
}
