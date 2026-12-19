import { useState, type CSSProperties } from 'react'
import Render, { defaultUrlTransform } from 'react-markdown'
import gfm from 'remark-gfm'
export type MarkdownMode = 'source' | 'preview' | 'split'
export interface MarkdownProps {
  value: string
  onChange?: (text: string) => void
  readOnly?: boolean
  defaultMode?: MarkdownMode
  resolveImage?: (src: string) => string | undefined
  onLink?: (href: string) => void
  className?: string
  height?: CSSProperties['height']
}
// A textarea exposes every line ending as LF. Keep the original line
// terminators outside the changed range, even in mixed-line-ending files.
function restoreEndings(source: string, previous: string, next: string) {
  if (!source.includes('\r')) return next
  const endings = source.match(/\r\n?|\n/g)!
  if (endings.every((e) => e === endings[0])) return next.replaceAll('\n', endings[0])
  let start = 0,
    end = next.length,
    oldEnd = previous.length
  while (start < end && previous[start] === next[start]) start++
  while (end > start && oldEnd > start && previous[oldEnd - 1] === next[end - 1]) {
    end--
    oldEnd--
  }
  let head = 0,
    tail = endings.length - (next.slice(end).match(/\n/g)?.length ?? 0)
  return next.replace(/\n/g, (_, i: number) =>
    i < start ? endings[head++] : i >= end ? endings[tail++] : endings[0],
  )
}
export function Markdown({
  value,
  onChange,
  readOnly,
  defaultMode = 'preview',
  resolveImage,
  onLink,
  className,
  height = 360,
}: MarkdownProps) {
  const [mode, set] = useState(defaultMode)
  const normalized = value.replace(/\r\n?/g, '\n')
  return (
    <section data-pd-component="Markdown" className={className}>
      <div data-tools="">
        {(['source', 'split', 'preview'] as const).map((id, i) => (
          <button type="button" key={id} aria-pressed={mode === id} onClick={() => set(id)}>
            {['源码', '分栏', '预览'][i]}
          </button>
        ))}
      </div>
      <div data-view={mode} style={{ height }}>
        <textarea
          aria-label="Markdown 源码"
          hidden={mode === 'preview'}
          readOnly={readOnly || !onChange}
          spellCheck={false}
          value={normalized}
          onChange={(e) => onChange?.(restoreEndings(value, normalized, e.target.value))}
        />
        <article data-body="" hidden={mode === 'source'}>
          <Render
            remarkPlugins={[gfm]}
            skipHtml
            components={{
              img({ src, alt }) {
                const url = typeof src === 'string' && src ? resolveImage?.(src) : undefined
                return url ? (
                  <img src={url} alt={alt ?? ''} />
                ) : (
                  <span data-slot="image-placeholder">{alt || '图片未加载'}</span>
                )
              },
              a({ href, children }) {
                return href ? (
                  <a
                    href={defaultUrlTransform(href)}
                    onClick={(e) => {
                      e.preventDefault()
                      onLink?.(href)
                    }}
                  >
                    {children}
                  </a>
                ) : (
                  <span>{children}</span>
                )
              },
            }}
          >
            {value}
          </Render>
        </article>
      </div>
    </section>
  )
}
