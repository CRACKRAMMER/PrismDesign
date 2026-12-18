import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type Key,
} from 'react'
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
  ...props
}: VirtualListProps<T>) {
  const { attrs, rest } = useAppearance('VirtualList', props)
  const t = useMessages()
  const ref = useRef<HTMLDivElement>(null)
  const [top, setTop] = useState(0)
  const view = Number.isFinite(height) && height > 0 ? height : 280
  const pad = Number.isFinite(overscan) ? Math.max(0, Math.floor(overscan)) : 3
  const [sizes, setSizes] = useState(() => new Map<Key, number>())
  const keys = useMemo(() => (measure ? items.map(itemKey) : null), [measure, items, itemKey])
  const offsets = useMemo(() => {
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
  const y = Math.max(0, Math.min(top, offsets[count] - 1))
  const visible = rowAt(offsets, y)
  const start = Math.max(0, visible - pad)
  const end = Math.min(count, rowAt(offsets, y + view) + pad + 1)
  const rows = useRef<HTMLDivElement>(null)
  const width = useRef(0)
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
      const next = reset ? new Map<Key, number>() : new Map(sizes)
      for (const [key, h] of changes) if (h > 0) next.set(key, h)
      setSizes(next)
    }
    // ResizeObserver delivers the initial measurement as well. Avoid a chain
    // of synchronous layout updates when the estimate greatly exceeds reality.
    const observer = new ResizeObserver(update)
    observer.observe(viewport)
    for (const node of nodes) observer.observe(node)
    return () => observer.disconnect()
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
  // Keep the first visible key in place when earlier history is inserted.
  const anchor = useRef<{ key: Key; offsets: number[]; delta: number } | null>(null)
  useLayoutEffect(() => {
    const old = anchor.current
    const viewport = ref.current!
    let next = viewport.scrollTop
    if (old && count && old.offsets !== offsets) {
      const index = items.findIndex((v, i) => itemKey(v, i) === old.key)
      if (index >= 0)
        next = Math.max(
          0,
          Math.min(
            offsets[index] +
              (measure ? Math.min(old.delta, offsets[index + 1] - offsets[index] - 1) : old.delta),
            viewport.scrollHeight - viewport.clientHeight,
          ),
        )
    }
    const index = Math.min(count - 1, rowAt(offsets, next))
    anchor.current = count
      ? { key: itemKey(items[index], index), offsets, delta: next - offsets[index] }
      : null
    if (viewport.scrollTop !== next) viewport.scrollTop = next
    if (viewport.scrollTop !== top) setTop(viewport.scrollTop)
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
        onScroll={(e) => setTop(e.currentTarget.scrollTop)}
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
