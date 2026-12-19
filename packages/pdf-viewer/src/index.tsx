import { useState, useEffect, useRef, type CSSProperties } from 'react'
import type { PDFDocumentProxy, RenderTask, TextLayer } from 'pdfjs-dist'
type PDF = typeof import('pdfjs-dist')
export interface PDFViewerProps {
  src: Blob | Uint8Array | string
  workerSrc?: string
  assetBase?: string
  height?: CSSProperties['height']
  className?: string
  onPageChange?: (page: number) => void
  onError?: (error: unknown) => void
}
export function PDFViewer({
  src,
  workerSrc,
  assetBase,
  height = 540,
  className,
  onPageChange,
  onError,
}: PDFViewerProps) {
  const host = useRef<HTMLDivElement>(null),
    sheet = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onPageChange, onError })
  useEffect(() => {
    callbacks.current = { onPageChange, onError }
  })
  const [pdf, setPdf] = useState<{ doc: PDFDocumentProxy; api: PDF }>()
  const [error, fail] = useState('')
  const [page, go] = useState(1),
    [zoom, scale] = useState(0),
    [rotation, rotate] = useState(0)
  const [width, resize] = useState(0),
    [query, find] = useState(''),
    [hit, select] = useState(0)
  const [matches, setMatches] = useState<number[]>([]),
    [searching, search] = useState(false)
  const [hasText, text] = useState(true)
  const needleRef = useRef('')
  function highlight() {
    const spans = Array.from(
      sheet.current?.querySelectorAll<HTMLSpanElement>('.textLayer span:not(.markedContent)') ?? [],
    )
    const needle = needleRef.current
    const chunks = spans.map((span) => span.textContent?.toLowerCase() ?? '')
    const content = chunks.join('')
    let start = 0,
      match = needle ? content.indexOf(needle) : -1
    // PDF text runs are often split at font or positioning changes. Apply
    // the same cross-run match that is used by the page search.
    for (const [i, span] of spans.entries()) {
      const end = start + chunks[i].length
      while (match >= 0 && match + needle.length <= start) match = content.indexOf(needle, match + 1)
      if (match >= 0 && match < end) span.dataset.match = 'true'
      else delete span.dataset.match
      start = end
    }
  }
  useEffect(() => {
    needleRef.current = query.trim().toLowerCase()
    highlight()
  }, [query])
  const [retry, reload] = useState(0)
  useEffect(() => {
    const ro = new ResizeObserver(([entry]) => resize(Math.floor(entry.contentRect.width)))
    ro.observe(host.current!)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    let cancelled = false,
      task: ReturnType<PDF['getDocument']> | undefined
    setPdf(undefined)
    go(1)
    scale(0)
    rotate(0)
    fail('')
    find('')
    text(true)
    lastRatio.current = 1
    async function load() {
      const api = await import('pdfjs-dist/legacy/build/pdf.mjs')
      const input =
        typeof src === 'string'
          ? { url: src }
          : { data: src instanceof Blob ? new Uint8Array(await src.arrayBuffer()) : src.slice() }
      if (cancelled) return
      api.GlobalWorkerOptions.workerSrc =
        workerSrc ?? new URL('./pdf.worker.min.mjs', import.meta.url).href
      task = api.getDocument({
        ...input,
        useSystemFonts: true,
        ...(assetBase
          ? {
              cMapUrl: assetBase + 'cmaps/',
              cMapPacked: true,
              standardFontDataUrl: assetBase + 'standard_fonts/',
              wasmUrl: assetBase + 'wasm/',
            }
          : {}),
      })
      const doc = await task.promise
      if (!cancelled) setPdf({ doc, api })
    }
    load().catch((e) => {
      if (!cancelled) {
        fail(e.name === 'PasswordException' ? '此文件需要密码' : '无法打开 PDF，请检查文件或重新载入')
        callbacks.current.onError?.(e)
      }
    })
    return () => {
      cancelled = true
      void task?.destroy().catch(() => {})
    }
  }, [src, workerSrc, assetBase, retry])
  useEffect(() => {
    setMatches([])
    select(0)
    const needle = query.trim().toLowerCase()
    if (!needle || !pdf) {
      search(false)
      return
    }
    let cancelled = false
    search(true)
    const timer = setTimeout(async () => {
      try {
        const result: number[] = []
        for (let n = 1; n <= pdf.doc.numPages; n++) {
          const content = await (await pdf.doc.getPage(n)).getTextContent()
          if (cancelled) return
          if (
            content.items
              .map((item) => ('str' in item ? item.str : ''))
              .join('')
              .toLowerCase()
              .includes(needle)
          )
            result.push(n)
        }
        setMatches(result)
        if (result.length) go(result[0])
      } catch (e) {
        if (!cancelled) callbacks.current.onError?.(e)
      } finally {
        if (!cancelled) search(false)
      }
    }, 180)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [pdf, query])
  useEffect(() => {
    if (pdf) callbacks.current.onPageChange?.(page)
  }, [page, pdf])
  useEffect(() => {
    if (!pdf || width < 1) return
    fail('')
    text(true)
    const root = sheet.current!
    let cancelled = false,
      render: RenderTask | undefined,
      layer: TextLayer | undefined
    const canvas = document.createElement('canvas'),
      overlay = document.createElement('div')
    overlay.className = 'textLayer'
    root.replaceChildren(canvas, overlay)
    async function paint() {
      const item = await pdf!.doc.getPage(page)
      if (cancelled) return
      const angle = (item.rotate + rotation) % 360
      const unit = item.getViewport({ scale: 1, rotation: angle })
      const ratio = zoom || Math.max(0.1, (width - 28) / unit.width)
      lastRatio.current = ratio
      const viewport = item.getViewport({ scale: ratio, rotation: angle })
      const dpr = Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(16000000 / (viewport.width * viewport.height)),
      )
      root.style.width = viewport.width + 'px'
      root.style.height = viewport.height + 'px'
      root.style.setProperty('--total-scale-factor', String(ratio * item.userUnit))
      canvas.width = Math.ceil(viewport.width * dpr)
      canvas.height = Math.ceil(viewport.height * dpr)
      render = item.render({ viewport, canvas, transform: [dpr, 0, 0, dpr, 0, 0] })
      layer = new pdf!.api.TextLayer({
        viewport,
        container: overlay,
        textContentSource: item.streamTextContent(),
      })
      await Promise.all([render.promise, layer.render()])
      if (cancelled) return
      fail('')
      text(!!overlay.textContent?.trim())
      highlight()
    }
    paint().catch((e) => {
      if (!cancelled) {
        fail('页面渲染失败')
        callbacks.current.onError?.(e)
      }
    })
    return () => {
      cancelled = true
      render?.cancel()
      layer?.cancel()
      root.replaceChildren()
      canvas.width = canvas.height = 0
    }
  }, [pdf, page, width, zoom, rotation])
  useEffect(() => {
    host.current?.scrollTo(0, 0)
  }, [page])
  const lastRatio = useRef(1)
  const total = pdf?.doc.numPages ?? 0
  function step(direction: number) {
    const i = (hit + direction + matches.length) % matches.length
    select(i)
    go(matches[i])
  }
  return (
    <section data-pd-component="PDFViewer" className={className}>
      <div data-tools="">
        <button type="button" disabled={page <= 1} onClick={() => go(page - 1)}>
          上一页
        </button>
        <input
          aria-label="页码"
          key={page}
          type="number"
          min={1}
          max={total}
          defaultValue={page}
          style={{ width: 70 }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              e.currentTarget.blur()
            }
          }}
          onBlur={(e) => {
            const n = e.target.valueAsNumber
            if (Number.isInteger(n) && n >= 1 && n <= total) go(n)
            else e.target.value = String(page)
          }}
        />{' '}
        / {total}
        <button type="button" disabled={page >= total} onClick={() => go(page + 1)}>
          下一页
        </button>
        <button type="button" onClick={() => scale(0)}>
          适宽
        </button>
        {[-1, 1].map((n) => (
          <button
            type="button"
            key={n}
            onClick={() => scale(Math.min(4, Math.max(0.25, (zoom || lastRatio.current) + n * 0.25)))}
          >
            {n < 0 ? '缩小' : '放大'}
          </button>
        ))}
        <button type="button" onClick={() => rotate((rotation + 90) % 360)}>
          旋转
        </button>
        <input
          type="search"
          aria-label="查找文字"
          style={{ width: 132 }}
          placeholder="查找文字"
          value={query}
          onChange={(e) => find(e.target.value)}
        />
        {query && (
          <>
            <span role="status">
              {searching
                ? '正在查找'
                : matches.length
                  ? hit + 1 + ' / ' + matches.length + ' 页'
                  : '无结果'}
            </span>
            <button type="button" disabled={!matches.length} onClick={() => step(-1)}>
              上一个
            </button>
            <button type="button" disabled={!matches.length} onClick={() => step(1)}>
              下一个
            </button>
          </>
        )}
        {error && (
          <button type="button" onClick={() => reload(retry + 1)}>
            重试
          </button>
        )}
      </div>
      {error ? (
        <div role="alert" data-info="">
          {error}
        </div>
      ) : !pdf ? (
        <div role="status" data-info="">
          正在打开 PDF…
        </div>
      ) : !hasText ? (
        <div data-info="">当前页没有可搜索的文字层</div>
      ) : null}
      <div ref={host} data-slot="pages" style={{ height }}>
        <div ref={sheet} aria-label={'第 ' + page + ' 页'} data-slot="page" />
      </div>
    </section>
  )
}
