# לוח חכם — Classroom Math Projector App

A 100% client-side, local-only, Hebrew RTL (`dir="rtl"`) classroom lesson management web app built for math teachers projecting onto a physical whiteboard.

## Tech Stack
- **React + TypeScript + Vite**
- **Tailwind CSS v4**
- **KaTeX** (RTL-safe inline & display LaTeX rendering)
- **Lucide Icons**
- **PDF.js (`pdfjs-dist`)** (local client-side PDF rendering with bundled worker)

## Key Features
- **Projector Safe Area & Calibration**: Pure `#000000` outer viewport, resizable 4-edge margins (`%` or `px`), yellow calibration frame with draggable edges, and 1-click room presets persisted in `localStorage`.
- **Keyboard-First Decluttered UI**:
  - Auto-hiding top command bar (hover top edge or click discreet `⚙️` corner button).
  - **Zen / Minimal Mode (`Z`)**: Center content + minimal countdown timer only, persisted in `localStorage`.
  - **3-State Right Sidebar (`R`)**: Cycles `Full` → `Mini` (timer + active block title) → `Hidden`.
  - **Collapsible Left Cognitive Anchor (`A`)**: Key formulas/rules with KaTeX (collapsed by default).
  - **Context-Aware Intermediate Results (`I`)**: Hidden when empty; quick chips (e.g., `א: m=2`) persisted per block.
- **Display & Whiteboard Modes**:
  - `content`, `split` (`S`: pure `#000000` writing zone + draggable divider + flip sides), `Quick-Peek` (`Q`), and `blackout` (`B`).
  - Global `Ctrl+V` clipboard image paste + drag-and-drop for images & local PDFs.
  - Transparent drawing overlay (`W`) with 4 pen colors (`1`–`4`), semi-transparent highlighter (`5`), `Ctrl+Z` undo, and `Shift+C` clear drawings.
- **Non-Destructive Classroom Tools**:
  - **Persistent Desmos Overlay (`D`)**: Hidden via CSS (`display: none`) rather than unmounted so graphs are preserved.
  - **Positive Class Points (`P` / `Shift+P`)**: Daily goal & cumulative points per class in `localStorage`.
  - **Games & Bonus Drawer (`G`)**: Built-in 2-minute *Target Number* (`משחק המטרה`), KaTeX bonus riddles, and drop-in local HTML games from `public/games/` (includes `public/games/slope-sprint.html`).
- **Fast Lesson Setup & AI JSON Import**:
  - 3 editable built-in templates (`שיעור 45 דק'`, `שיעור כפול 90 דק'`, `שיעור חזרה למבחן`).
  - Tolerant JSON import + 1-click **Copy AI Prompt** (`העתק פרומפט ל-AI`).
  - Hold `H` for private **Teacher HUD** (`teacherNote`); press `?` (`Shift+/`) for the shortcuts cheatsheet.

## Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
npm run preview
```
