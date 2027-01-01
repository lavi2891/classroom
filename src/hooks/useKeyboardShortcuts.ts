import { useEffect } from 'react'

export interface KeyboardShortcutHandlers {
  onToggleTimer: () => void
  onNextBlock: () => void
  onPrevBlock: () => void
  onAddMinute: () => void
  onSubtractMinute: () => void
  onToggleBlackout: () => void
  onToggleSplit: () => void
  onToggleAnchor: () => void
  onToggleTimelineReveal: () => void
  onToggleFullscreen: () => void
  onToggleDrawing: () => void
  onSelectPenColor: (digit: 1 | 2 | 3 | 4) => void
  onSelectHighlighter: () => void
  onUndoStroke: () => void
  onClearStrokes: () => void
  onToggleQuickPeek: () => void
  onToggleDesmos: () => void
  onAddClassPoint: () => void
  onSubtractClassPoint: () => void
  onToggleGames: () => void
  onToggleShortcuts: () => void
  onToggleZenMode: () => void
  onCycleRightSidebar: () => void
  onOpenIntermediateResults: () => void
  onSetTeacherHudVisible: (visible: boolean) => void
  onEscape: () => void
  isBlackout: boolean
  isShortcutsOpen: boolean
  isModalBlocking: boolean
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable) return true
  return Boolean(target.closest('[contenteditable="true"], [contenteditable=""]'))
}

/**
 * Global keyboard shortcuts strictly keyed on physical `event.code`
 * so every shortcut works identically when the OS keyboard is set to Hebrew.
 */
export function useKeyboardShortcuts(handlers: KeyboardShortcutHandlers): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const editable = isEditableTarget(event.target)

      // Escape: always dismiss blackout immediately; otherwise blur editable input or return to normal view
      if (event.code === 'Escape') {
        if (handlers.isBlackout) {
          event.preventDefault()
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur()
          }
          handlers.onEscape()
          return
        }
        if (editable && event.target instanceof HTMLElement) {
          event.target.blur()
          return
        }
        event.preventDefault()
        handlers.onEscape()
        return
      }

      // Never intercept shortcuts while typing in inputs, textareas, selects, or contenteditable
      if (editable) return

      // Shift+Slash (`?`) toggles Shortcuts Cheatsheet modal even when it is currently open
      if (
        event.shiftKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        event.code === 'Slash'
      ) {
        if (!handlers.isModalBlocking || handlers.isShortcutsOpen) {
          event.preventDefault()
          handlers.onToggleShortcuts()
        }
        return
      }

      // When any blocking modal is open, don't fire stage shortcuts
      if (handlers.isModalBlocking) return

      // Ctrl+Z / Cmd+Z -> Undo last drawing stroke (works in Hebrew keyboard layout via event.code)
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.code === 'KeyZ') {
        event.preventDefault()
        handlers.onUndoStroke()
        return
      }

      // Ignore any other Ctrl / Meta / Alt combos so browser shortcuts (including Ctrl+V paste) work naturally
      if (event.ctrlKey || event.metaKey || event.altKey) return

      // Shift combos: Shift+KeyC (clear drawings) and Shift+KeyP (silent -1 class point)
      if (event.shiftKey) {
        if (event.code === 'KeyC') {
          event.preventDefault()
          handlers.onClearStrokes()
        } else if (event.code === 'KeyP') {
          event.preventDefault()
          handlers.onSubtractClassPoint()
        }
        return
      }

      switch (event.code) {
        case 'KeyZ': {
          event.preventDefault()
          handlers.onToggleZenMode()
          break
        }
        case 'KeyR': {
          event.preventDefault()
          handlers.onCycleRightSidebar()
          break
        }
        case 'KeyI': {
          event.preventDefault()
          handlers.onOpenIntermediateResults()
          break
        }
        case 'KeyH': {
          event.preventDefault()
          handlers.onSetTeacherHudVisible(true)
          break
        }
        case 'Space': {
          event.preventDefault()
          if (document.activeElement instanceof HTMLButtonElement) {
            document.activeElement.blur()
          }
          handlers.onToggleTimer()
          break
        }
        case 'PageDown': {
          event.preventDefault()
          handlers.onNextBlock()
          break
        }
        case 'PageUp': {
          event.preventDefault()
          handlers.onPrevBlock()
          break
        }
        case 'Equal':
        case 'NumpadAdd': {
          event.preventDefault()
          handlers.onAddMinute()
          break
        }
        case 'Minus':
        case 'NumpadSubtract': {
          event.preventDefault()
          handlers.onSubtractMinute()
          break
        }
        case 'KeyB': {
          event.preventDefault()
          handlers.onToggleBlackout()
          break
        }
        case 'KeyS': {
          event.preventDefault()
          handlers.onToggleSplit()
          break
        }
        case 'KeyQ': {
          event.preventDefault()
          handlers.onToggleQuickPeek()
          break
        }
        case 'KeyW': {
          event.preventDefault()
          handlers.onToggleDrawing()
          break
        }
        case 'KeyD': {
          event.preventDefault()
          handlers.onToggleDesmos()
          break
        }
        case 'KeyP': {
          event.preventDefault()
          handlers.onAddClassPoint()
          break
        }
        case 'KeyG': {
          event.preventDefault()
          handlers.onToggleGames()
          break
        }
        case 'Digit1': {
          event.preventDefault()
          handlers.onSelectPenColor(1)
          break
        }
        case 'Digit2': {
          event.preventDefault()
          handlers.onSelectPenColor(2)
          break
        }
        case 'Digit3': {
          event.preventDefault()
          handlers.onSelectPenColor(3)
          break
        }
        case 'Digit4': {
          event.preventDefault()
          handlers.onSelectPenColor(4)
          break
        }
        case 'Digit5': {
          event.preventDefault()
          handlers.onSelectHighlighter()
          break
        }
        case 'KeyA': {
          event.preventDefault()
          handlers.onToggleAnchor()
          break
        }
        case 'KeyT': {
          event.preventDefault()
          handlers.onToggleTimelineReveal()
          break
        }
        case 'KeyF': {
          event.preventDefault()
          handlers.onToggleFullscreen()
          break
        }
        default:
          break
      }
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'KeyH') {
        handlers.onSetTeacherHudVisible(false)
      }
    }

    const handleBlur = () => {
      handlers.onSetTeacherHudVisible(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', handleBlur)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', handleBlur)
    }
  }, [handlers])
}
