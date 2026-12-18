import { styled, type Part } from './appearance'
import { useMessages } from './locale'
import * as R from 'react'
import { InternalButton as Button } from './button'
import s from './ui.module.css'
type Child = R.ReactNode
function AppShell({
  skin,
  sidebar,
  header,
  children,
  footer,
}: R.PropsWithChildren<{ sidebar?: Child; header?: Child; footer?: Child }> & Part) {
  return (
    <div {...skin} className={s.stack}>
      {header}
      <div
        data-slot="shell-body"
        style={{
          display: 'grid',
          gridTemplateColumns: sidebar ? 'minmax(110px,24%) minmax(0,1fr)' : '1fr',
        }}
      >
        {sidebar && <aside className={s.stack}>{sidebar}</aside>}
        <main>{children}</main>
      </div>
      {footer}
    </div>
  )
}
function scrollParent(node: HTMLElement) {
  for (let root = node.parentElement; root && root !== document.body; root = root.parentElement) {
    if (/^(auto|scroll|overlay)$/.test(getComputedStyle(root).overflowY)) return root
  }
  return null
}
function InfiniteScroll({
  skin,
  children,
  onLoad,
  hasMore,
  threshold = 80,
  auto = true,
  endMessage,
  loadingMessage,
  ...rest
}: Omit<R.ComponentPropsWithoutRef<'div'>, 'onLoad'> &
  Part & {
    children?: Child
    onLoad: () => Promise<void>
    hasMore: boolean
    threshold?: number
    auto?: boolean
    endMessage?: Child
    loadingMessage?: Child
  }) {
  const t = useMessages()
  const [state, set] = R.useState<'more' | 'loading' | 'retry'>('more')
  const pending = R.useRef(false)
  const sentinel = R.useRef<HTMLDivElement>(null)
  const previousHeight = R.useRef<number | undefined>(undefined)
  const [page, advance] = R.useReducer((n) => n + 1, 0)
  const load = R.useCallback(async () => {
    if (pending.current || !hasMore) return
    pending.current = true
    if (sentinel.current)
      previousHeight.current = (
        scrollParent(sentinel.current) ?? sentinel.current.parentElement
      )?.scrollHeight
    set('loading')
    try {
      await onLoad()
      advance()
      set('more')
    } catch {
      set('retry')
    } finally {
      pending.current = false
    }
  }, [hasMore, onLoad])
  const current = R.useRef(load)
  R.useLayoutEffect(() => {
    current.current = load
  }, [load])
  R.useEffect(() => {
    const node = sentinel.current
    if (!node || !auto || !hasMore || state !== 'more' || !window.IntersectionObserver) return
    // Recheck short pages after appending, but do not loop when a request added nothing.
    const root = scrollParent(node)
    let stalled =
      previousHeight.current !== undefined &&
      (root ?? node.parentElement)?.scrollHeight === previousHeight.current
    let watching = true
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) stalled = false
        else if (watching && !stalled) void current.current()
      },
      {
        root,
        rootMargin: '0px 0px ' + (Number.isFinite(threshold) ? Math.max(0, threshold) : 80) + 'px 0px',
      },
    )
    obs.observe(node)
    return () => {
      watching = false
      obs.disconnect()
    }
  }, [auto, hasMore, state, threshold, page])
  return (
    <div {...rest} {...skin} data-state={hasMore ? state : 'end'} aria-busy={state === 'loading'}>
      {children}
      <div data-slot="sentinel" ref={sentinel}>
        <span role="status">
          {!hasMore
            ? endMessage === undefined
              ? t.noMore
              : endMessage
            : state === 'retry'
              ? t.loadFailed
              : state === 'loading'
                ? (loadingMessage ?? t.loading)
                : null}
        </span>
        {hasMore && (
          <Button disabled={state === 'loading'} onClick={load}>
            {state === 'retry' ? t.retry : t.more}
          </Button>
        )}
      </div>
    </div>
  )
}

const StyledAppShell = styled('AppShell', AppShell)
const StyledInfiniteScroll = styled('InfiniteScroll', InfiniteScroll)
export { StyledAppShell as AppShell, StyledInfiniteScroll as InfiniteScroll }
