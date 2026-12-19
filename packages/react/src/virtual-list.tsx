import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type Key,
} from 'react'
import { flushSync } from 'react-dom'
import { useAppearance, type Appearance } from './appearance'
import { useMessages } from './locale'
import { InternalEmpty } from './basic'
import s from './ui.module.css'

export type VirtualListProps<T> = Omit<ComponentProps<'div'>, 'children' | 'ref'> &
  Appearance<'VirtualList'> & {
    items: readonly T[]
    itemKey: (item: T, index: number) => Key
    renderItem: (item: T, index: number) => ReactNode
    /** Pixel height, including spacing. Supply a function for known variable heights. */
    itemHeight: number | ((item: T, index: number) => number)
    /** Observe rendered rows; itemHeight supplies estimates until measured. */
    measure?: boolean
    height?: number
    overscan?: number
    empty?: ReactNode
    footer?: ReactNode
    /** Pin new messages only while the reader is at the bottom. */
    followOutput?: boolean
  }
function rowAt(offsets: number[], y: number) {
  let lo = 0,
    hi = offsets.length - 1
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2)
    if (offsets[mid] <= y) lo = mid
    else hi = mid - 1
  }
  return lo
}
export function VirtualList<T>({
  items,
  itemKey,
  renderItem,
  itemHeight,
  measure = false,
  height = 280,
  overscan = 3,
  empty,
  footer,
  followOutput = false,
  ...props
}: VirtualListProps<T>) {
  const { attrs, rest } = useAppearance('VirtualList', props)
  const t = useMessages()
  const ref = useRef<HTMLDivElement>(null)
  const view = Number.isFinite(height) && height > 0 ? height : 280
  const pad = Number.isFinite(overscan) ? Math.max(0, Math.floor(overscan)) : 3
  const [sizes, setSizes] = useState(() => new Map<Key, number>())
  // A new inline key function does not invalidate measurements if its keys are unchanged.
  const computed = useMemo(() => (measure ? items.map(itemKey) : null), [items, itemKey, measure])
  const [committed, setAnchor] = useState<ReturnType<typeof position> | null>(null)
  const cached: Key[] | null = committed?.keys ?? null
  const keys: Key[] | null =
    computed &&
    cached &&
    computed.length === cached.length &&
    computed.every((key, i) => key === cached[i])
      ? cached
      : computed
  const offsets: number[] = useMemo(() => {
    const positions = [0]
    items.forEach((item, i) => {
      const size = typeof itemHeight === 'function' ? itemHeight(item, i) : itemHeight
      if (!(size > 0 && Number.isFinite(size)))
        throw RangeError('VirtualList: itemHeight must be positive and finite')
      positions.push(positions[i] + (keys ? (sizes.get(keys[i]) ?? size) : size))
    })
    return positions
  }, [items, itemHeight, keys, sizes])
  const count = items.length
  // Choose the next window from the last committed key *before* React reconciles
  // the rows. Correcting scrollTop alone after a prepend would remount focused rows.
  function position(top: number, maxTop: number) {
    return { top, maxTop, items, itemKey, offsets, keys, view }
  }
  const estimate = Math.max(0, offsets[count] - view)
  const anchor = committed ?? position(followOutput ? estimate : 0, estimate)
  const changed = anchor.offsets !== offsets || view !== anchor.view
  // Render a provisional window from committed data only. Resolve any scroll
  // that arrived before the browser dispatched its event in the layout phase.
  function translate(live: number, maxTop: number) {
    if (followOutput && live >= anchor.maxTop - 1) return maxTop
    if (!anchor.items.length) return live
    const prior = Math.min(anchor.items.length - 1, rowAt(anchor.offsets, live))
    const key = anchor.itemKey(anchor.items[prior], prior)
    const index = items.findIndex((item, i) => itemKey(item, i) === key)
    if (index < 0) return live
    const delta = live - anchor.offsets[prior]
    return offsets[index] + Math.min(delta, Math.max(0, offsets[index + 1] - offsets[index] - 1))
  }
  const top = changed ? translate(anchor.top, estimate) : anchor.top
  const y = Math.max(0, Math.min(top, offsets[count] - 1))
  const visible = rowAt(offsets, y)
  const start = Math.max(0, visible - pad)
  const end = Math.min(count, rowAt(offsets, y + view) + pad + 1)
  const rows = useRef<HTMLDivElement>(null)
  const width = useRef(0)
  const measuring = useRef(false)
  useLayoutEffect(() => {
    if (!keys || !rows.current) {
      if (sizes.size) setSizes(new Map())
      return
    }
    const viewport = ref.current!
    const nodes = Array.from(rows.current.children) as HTMLElement[]
    const update = () => {
      if (!viewport.clientWidth) return
      const reset = width.current !== viewport.clientWidth
      width.current = viewport.clientWidth
      const changes = nodes.map((node, i) => [keys[start + i], node.offsetHeight] as const)
      if (!reset && !changes.some(([key, h]) => h > 0 && sizes.get(key) !== h)) return
      // Retain offscreen estimates until each row is measured at the new width.
      const next = new Map(sizes)
      for (const [key, h] of changes) if (h > 0) next.set(key, h)
      // An already visible row can reflow above the anchor. Commit its new
      // offset before paint, without forcing a synchronous initial measurement.
      if (changes.some(([key, h]) => sizes.has(key) && sizes.get(key) !== h && h > 0)) {
        measuring.current = true
        try {
          flushSync(() => setSizes(next))
        } finally {
          measuring.current = false
        }
      } else setSizes(next)
    }
    // ResizeObserver delivers the initial measurement as well. Avoid a chain
    // of synchronous layout updates when the estimate greatly exceeds reality.
    const observer = new viewport.ownerDocument.defaultView!.ResizeObserver(update)
    const observe = () => {
      observer.observe(viewport)
      for (const node of nodes) observer.observe(node)
    }
    // Re-observing the same nodes inside a synchronous ResizeObserver delivery
    // schedules another notification at the same depth, which WebKit rejects.
    const win = viewport.ownerDocument.defaultView!
    const frame = measuring.current ? win.requestAnimationFrame(observe) : undefined
    if (frame === undefined) observe()
    return () => {
      if (frame !== undefined) win.cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [keys, sizes, start, end])
  useLayoutEffect(() => {
    if (!keys) return
    const active = new Set(keys)
    setSizes((prev) => {
      for (const key of prev.keys()) {
        if (!active.has(key)) return new Map([...prev].filter(([k]) => active.has(k)))
      }
      return prev
    })
  }, [keys])
  useLayoutEffect(() => {
    const viewport = ref.current!
    const maxTop = Math.max(0, viewport.scrollHeight - viewport.clientHeight)
    const live = viewport.scrollTop
    const clamped = Math.min(anchor.top, maxTop)
    const origin = Math.abs(live - clamped) < 1 ? anchor.top : live
    const target =
      !committed && followOutput
        ? maxTop
        : changed || maxTop !== anchor.maxTop
          ? translate(origin, maxTop)
          : live
    if (Math.abs(target - live) >= 0.5) viewport.scrollTop = target
    if (!committed || changed || viewport.scrollTop !== anchor.top || maxTop !== anchor.maxTop)
      setAnchor(position(viewport.scrollTop, maxTop))
  })
  return (
    <div {...rest} {...attrs}>
      <div
        ref={ref}
        data-slot="viewport"
        className={s.virtualViewport}
        role="region"
        aria-label={rest['aria-label'] ?? t.list}
        tabIndex={count ? 0 : undefined}
        style={{ height: view }}
        onScroll={(e) => {
          const next = e.currentTarget.scrollTop
          if (next !== anchor.top)
            setAnchor(
              position(next, Math.max(0, e.currentTarget.scrollHeight - e.currentTarget.clientHeight)),
            )
        }}
      >
        <div role="list" aria-label={rest['aria-label']}>
          {count ? (
            <div ref={rows} role="presentation" style={{ height: offsets[count], position: 'relative' }}>
              {items.slice(start, end).map((item, n) => {
                const index = start + n
                return (
                  <div
                    role="listitem"
                    key={itemKey(item, index)}
                    data-slot="row"
                    aria-setsize={count}
                    aria-posinset={index + 1}
                    style={{
                      position: 'absolute',
                      insetInline: 0,
                      top: offsets[index],
                      height: measure ? undefined : offsets[index + 1] - offsets[index],
                      overflow: 'hidden',
                    }}
                  >
                    {renderItem(item, index)}
                  </div>
                )
              })}
            </div>
          ) : (
            <div role="listitem">{empty ?? <InternalEmpty />}</div>
          )}
        </div>
        {footer}
      </div>
    </div>
  )
}
