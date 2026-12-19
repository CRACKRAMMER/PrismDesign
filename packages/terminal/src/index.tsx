import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type Ref,
} from 'react'
import type { Terminal as XTerm, ITheme } from '@xterm/xterm'

type Output = string | Uint8Array
export interface TerminalHandle {
  write(data: Output): void
  reset(): void
  focus(): void
  fit(): { cols: number; rows: number } | undefined
}
export interface TerminalProps
  extends Omit<ComponentProps<'div'>, 'children' | 'ref' | 'onInput' | 'onResize' | 'onError'> {
  ref?: Ref<TerminalHandle>
  readOnly?: boolean
  theme?: ITheme
  scrollback?: number
  fontSize?: number
  fontFamily?: string
  lineHeight?: number
  onReady?: (terminal: TerminalHandle) => void
  onInput?: (data: string) => void
  onResize?: (cols: number, rows: number) => void
  onLink?: (url: string) => void
  onError?: (error: unknown) => void
}
function options(p: TerminalProps) {
  return {
    theme: { background: '#101622', foreground: '#e9eef7', cursor: '#91acff', ...p.theme },
    disableStdin: !!p.readOnly,
    cursorStyle: 'bar' as const,
    fontSize: p.fontSize ?? 14,
    fontFamily: p.fontFamily ?? 'ui-monospace, monospace',
    lineHeight: p.lineHeight ?? 1.25,
    scrollback: p.scrollback ?? 5000,
  }
}
function configure(term: XTerm, p: TerminalProps) {
  term.options = options(p)
  if (term.textarea) {
    term.textarea.readOnly = !!p.readOnly
    term.textarea.setAttribute('aria-label', p['aria-label'] ?? 'Terminal')
  }
}
export function Terminal(props: TerminalProps) {
  const {
    ref,
    readOnly,
    theme,
    fontSize,
    fontFamily,
    lineHeight,
    scrollback,
    onReady,
    onInput,
    onLink,
    onResize,
    onError,
    style,
    ...dom
  } = props
  const host = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const current = useRef<{ term: XTerm; fit: TerminalHandle['fit'] } | null>(null)
  const pending = useRef<Output[]>([])
  const mounted = useRef(false)
  const focusPending = useRef(false)
  const [failed, setFailed] = useState(false)
  const [generation, restart] = useState(0)
  const [handle] = useState<TerminalHandle>(() => ({
    write(data) {
      if (!mounted.current) return
      if (current.current) current.current.term.write(data)
      else pending.current.push(typeof data === 'string' ? data : data.slice())
    },
    reset() {
      if (!mounted.current) return
      // Discard pending parser state as well as scrollback, including partial UTF-8.
      pending.current = []
      current.current = null
      setFailed(false)
      restart((n) => n + 1)
    },
    fit: () => (mounted.current ? current.current?.fit() : undefined),
    focus() {
      if (!mounted.current) return
      if (current.current) current.current.term.focus()
      else focusPending.current = true
    },
  }))
  // A host may keep a stream callback beyond this view's lifetime. Do not
  // accumulate a backlog or send any input after the handle is detached.
  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      pending.current = []
      focusPending.current = false
      current.current = null
    }
  }, [])
  useImperativeHandle(ref, () => handle, [handle])
  useLayoutEffect(() => {
    latest.current = props
  })
  useLayoutEffect(() => {
    const active = current.current
    if (active) {
      configure(active.term, latest.current)
      active.fit()
    }
  }, [readOnly, theme, fontSize, fontFamily, lineHeight, scrollback, props['aria-label']])
  useEffect(() => {
    const el = host.current!
    let disposed = false,
      term: XTerm | undefined,
      observer: ResizeObserver | undefined
    async function mount() {
      const [{ Terminal: Engine }, { FitAddon }, { WebLinksAddon }] = await Promise.all([
        import('@xterm/xterm'),
        import('@xterm/addon-fit'),
        import('@xterm/addon-web-links'),
      ])
      if (disposed || !mounted.current) return
      const activate = (event: MouseEvent, url: string) => {
        event.preventDefault()
        if (/^https?:\/\//i.test(url)) latest.current.onLink?.(url)
      }
      const engine = (term = new Engine({ ...options(latest.current), linkHandler: { activate } }))
      const sizing = new FitAddon()
      engine.loadAddon(sizing)
      engine.loadAddon(new WebLinksAddon(activate))
      engine.open(el)
      configure(engine, latest.current)
      let cols = 0,
        rows = 0
      const fit = () => {
        if (
          disposed ||
          !mounted.current ||
          current.current?.term !== engine ||
          !el.clientWidth ||
          !el.clientHeight ||
          !sizing.proposeDimensions()
        )
          return
        sizing.fit()
        if (cols !== engine.cols || rows !== engine.rows) {
          cols = engine.cols
          rows = engine.rows
          latest.current.onResize?.(cols, rows)
        }
        return { cols, rows }
      }
      engine.onData((data) => {
        if (!latest.current.readOnly && current.current?.term === engine) latest.current.onInput?.(data)
      })
      current.current = { term: engine, fit }
      for (const data of pending.current) engine.write(data)
      pending.current = []
      observer = new ResizeObserver(fit)
      observer.observe(el)
      fit()
      if (current.current?.term !== engine) return
      if (focusPending.current) {
        focusPending.current = false
        engine.focus()
      }
      latest.current.onReady?.(handle)
    }
    mount().catch((error) => {
      if (disposed || !mounted.current) return
      observer?.disconnect()
      term?.dispose()
      term = undefined
      current.current = null
      setFailed(true)
      latest.current.onError?.(error)
    })
    return () => {
      disposed = true
      observer?.disconnect()
      current.current = null
      term?.dispose()
    }
  }, [generation, handle])
  return (
    <div
      {...dom}
      data-pd-component="Terminal"
      data-readonly={!!readOnly}
      data-pd-no-swipe=""
      style={{ backgroundColor: theme?.background, ...style }}
    >
      <div ref={host} data-slot="screen" style={{ height: '100%' }} />
      {failed && <div role="alert">Terminal unavailable</div>}
    </div>
  )
}
