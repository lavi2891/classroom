import katex from 'katex'
import React, { useMemo } from 'react'

interface MathContentProps {
  content: string
  className?: string
  compact?: boolean
}

type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'math'; value: string }

function renderKatexHtml(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expr.trim(), {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    })
  } catch {
    return expr
  }
}

/**
 * Splits a single prose line into plain text, **bold** spans, and inline math ($...$ or \(...\)).
 */
function tokenizeInline(line: string): InlineToken[] {
  const tokens: InlineToken[] = []
  const regex = /(\\\((.+?)\\\)|\$([^$\n]+?)\$|\*\*(.+?)\*\*)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: line.slice(lastIndex, match.index) })
    }
    if (match[2] !== undefined) {
      tokens.push({ type: 'math', value: match[2] })
    } else if (match[3] !== undefined) {
      tokens.push({ type: 'math', value: match[3] })
    } else if (match[4] !== undefined) {
      tokens.push({ type: 'bold', value: match[4] })
    }
    lastIndex = regex.lastIndex
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'text', value: line.slice(lastIndex) })
  }

  return tokens
}

export function MathText({ text }: { text: string }) {
  const tokens = useMemo(() => tokenizeInline(text), [text])

  return (
    <>
      {tokens.map((token, idx) => {
        if (token.type === 'math') {
          return (
            <span
              key={idx}
              dir="ltr"
              className="math-inline"
              dangerouslySetInnerHTML={{ __html: renderKatexHtml(token.value, false) }}
            />
          )
        }
        if (token.type === 'bold') {
          return (
            <strong key={idx} className="font-bold text-white">
              <MathText text={token.value} />
            </strong>
          )
        }
        return <React.Fragment key={idx}>{token.value}</React.Fragment>
      })}
    </>
  )
}

const InlineLine = MathText

type BlockSegment =
  | { type: 'display-math'; expr: string }
  | { type: 'heading'; text: string }
  | { type: 'callout'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: { num: string; text: string }[] }
  | { type: 'paragraph'; text: string }

/**
 * Parses lightweight structured Hebrew math lesson text with $$...$$, \[...\],
 * inline $...$, headings (###), callouts (>), and ordered/unordered lists.
 */
function parseBlocks(source: string): BlockSegment[] {
  const segments: BlockSegment[] = []
  // First split out display math blocks ($$...$$ or \[...\])
  const displayRegex = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])/g
  const parts = source.split(displayRegex)

  for (const part of parts) {
    if (!part.trim()) continue

    if (
      (part.startsWith('$$') && part.endsWith('$$')) ||
      (part.startsWith('\\[') && part.endsWith('\\]'))
    ) {
      const expr = part.slice(2, -2)
      segments.push({ type: 'display-math', expr })
      continue
    }

    const lines = part.split('\n')
    let i = 0
    while (i < lines.length) {
      const rawLine = lines[i].trim()
      if (!rawLine) {
        i++
        continue
      }

      // Heading
      if (rawLine.startsWith('### ')) {
        segments.push({ type: 'heading', text: rawLine.slice(4).trim() })
        i++
        continue
      }

      // Callout
      if (rawLine.startsWith('> ')) {
        const calloutLines: string[] = [rawLine.slice(2).trim()]
        i++
        while (i < lines.length && lines[i].trim().startsWith('> ')) {
          calloutLines.push(lines[i].trim().slice(2).trim())
          i++
        }
        segments.push({ type: 'callout', text: calloutLines.join(' ') })
        continue
      }

      // Unordered list
      if (rawLine.startsWith('- ') || rawLine.startsWith('• ')) {
        const items: string[] = []
        while (
          i < lines.length &&
          (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('• '))
        ) {
          items.push(lines[i].trim().slice(2).trim())
          i++
        }
        segments.push({ type: 'ul', items })
        continue
      }

      // Ordered list
      if (/^\d+\.\s+/.test(rawLine)) {
        const items: { num: string; text: string }[] = []
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          const m = /^(\d+)\.\s+(.*)$/.exec(lines[i].trim())
          if (m) {
            items.push({ num: m[1], text: m[2] })
          }
          i++
        }
        segments.push({ type: 'ol', items })
        continue
      }

      // Paragraph (combine consecutive plain lines)
      const paraLines: string[] = [rawLine]
      i++
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !lines[i].trim().startsWith('### ') &&
        !lines[i].trim().startsWith('> ') &&
        !lines[i].trim().startsWith('- ') &&
        !lines[i].trim().startsWith('• ') &&
        !/^\d+\.\s+/.test(lines[i].trim())
      ) {
        paraLines.push(lines[i].trim())
        i++
      }
      segments.push({ type: 'paragraph', text: paraLines.join(' ') })
    }
  }

  return segments
}

export const MathContent: React.FC<MathContentProps> = ({
  content,
  className = '',
  compact = false,
}) => {
  const segments = useMemo(() => parseBlocks(content), [content])

  return (
    <div
      className={`${compact ? 'space-y-2 leading-relaxed anchor-math' : 'space-y-4 leading-relaxed'} text-slate-100 ${className}`}
    >
      {segments.map((seg, idx) => {
        switch (seg.type) {
          case 'display-math':
            return (
              <div
                key={idx}
                dir="ltr"
                className="math-block"
                dangerouslySetInnerHTML={{ __html: renderKatexHtml(seg.expr, true) }}
              />
            )

          case 'heading':
            return (
              <h3
                key={idx}
                className={`${
                  compact ? 'text-sm mt-2' : 'text-[1.18em] mt-5'
                } font-bold text-sky-300 tracking-tight`}
              >
                <InlineLine text={seg.text} />
              </h3>
            )

          case 'callout':
            return (
              <div
                key={idx}
                className={`${
                  compact ? 'p-2.5 text-[0.95em]' : 'px-5 py-3.5 text-[0.98em]'
                } rounded-xl bg-amber-500/10 border-r-4 border-amber-400 text-amber-100/95`}
              >
                <InlineLine text={seg.text} />
              </div>
            )

          case 'ul':
            return (
              <ul key={idx} className={compact ? 'space-y-1.5' : 'space-y-2.5'}>
                {seg.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="flex items-start gap-2.5">
                    <span
                      className={`${
                        compact ? 'mt-2 h-1.5 w-1.5' : 'mt-2.5 h-2 w-2'
                      } rounded-full bg-sky-400 shrink-0`}
                    />
                    <span className="flex-1">
                      <InlineLine text={item} />
                    </span>
                  </li>
                ))}
              </ul>
            )

          case 'ol':
            return (
              <ol key={idx} className={compact ? 'space-y-1.5' : 'space-y-3'}>
                {seg.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="flex items-start gap-3">
                    <span
                      className={`${
                        compact ? 'h-5 w-5 text-xs' : 'h-7 w-7 text-[0.82em]'
                      } inline-flex items-center justify-center rounded-lg bg-slate-800 border border-slate-700 text-sky-300 font-bold shrink-0 mt-0.5 font-mono-tabular`}
                    >
                      {item.num}
                    </span>
                    <span className="flex-1">
                      <InlineLine text={item.text} />
                    </span>
                  </li>
                ))}
              </ol>
            )

          case 'paragraph':
            return (
              <p key={idx} className="text-slate-100/95">
                <InlineLine text={seg.text} />
              </p>
            )
        }
      })}
    </div>
  )
}
