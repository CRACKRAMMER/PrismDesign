import { styled, type Part } from './appearance'
import { InternalCard as Card } from './card'
import { useState, useRef, useEffect, type PropsWithChildren, type ReactNode } from 'react'
import { useMessages } from './locale'
import s from './ui.module.css'

type ToastProps = PropsWithChildren<{
  duration?: number
  onClose?: () => void
  paused?: boolean
  expanded?: boolean
  resetKey?: string | number
}>
function ToastItem({ skin, children, duration = 4000, paused, expanded, onClose }: ToastProps & Part) {
  const [hover, setHover] = useState(false),
    [focus, setFocus] = useState(false),
    [shown, setShown] = useState(true)
  const left = useRef(duration),
    callback = useRef(onClose)
  callback.current = onClose
  const suspended = hover || focus || paused || expanded
  useEffect(() => {
    if (!shown || suspended || duration <= 0 || !Number.isFinite(duration)) return
    const start = performance.now()
    const timer = setTimeout(() => {
      setShown(false)
      callback.current?.()
    }, left.current)
    return () => {
      clearTimeout(timer)
      left.current = Math.max(0, left.current - (performance.now() - start))
    }
  }, [suspended, shown, duration])
  return shown ? (
    <Card
      {...skin}
      role="status"
      data-slot="toast"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false)
      }}
    >
      {children}
    </Card>
  ) : null
}
function ToastRoot({ resetKey, ...p }: ToastProps & Part) {
  return (
    <ToastItem
      key={JSON.stringify([typeof resetKey, String(resetKey), String(p.duration ?? 4000)])}
      {...p}
    />
  )
}
function Viewport({
  children,
  position = 'top-end',
  label,
}: {
  children: ReactNode
  position?: 'top-end' | 'bottom-end' | 'top-start' | 'bottom-start'
  label?: string
}) {
  const t = useMessages()
  return (
    <section
      className={s.viewport}
      aria-label={label ?? t.notifications}
      data-position={position}
      data-slot="toast-viewport"
    >
      {children}
    </section>
  )
}
export const Toast = Object.assign(styled('Toast', ToastRoot), { Viewport })
