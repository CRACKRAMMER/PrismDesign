import { useLayoutEffect, useState, useRef, type RefObject, type ComponentProps } from 'react'
import { createPortal } from 'react-dom'
import { useLayer, type DismissReason } from '@crackrammer/prism-design-headless'
import s from './ui.module.css'

type Anchor = RefObject<HTMLElement | null>
export function resolvePortalContainer(trigger: HTMLElement, container?: HTMLElement | null) {
  const modal = trigger.closest<HTMLElement>('dialog[open]')
  const scope = trigger.closest<HTMLElement>('[data-pd-root]')
  if (
    container?.isConnected &&
    container.ownerDocument === trigger.ownerDocument &&
    (!modal || modal.contains(container))
  )
    return container
  if (modal && (!scope || !modal.contains(scope))) return modal
  return scope ?? trigger.ownerDocument.body
}

export function usePortalContainer(anchor: Anchor, open: boolean, container?: HTMLElement | null) {
  const [host, setHost] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    const el = anchor.current
    if (!el || !open) {
      setHost(null)
      return
    }
    const update = () =>
      setHost(el.closest('dialog:not([open])') ? null : resolvePortalContainer(el, container))
    update()
    const observer = new MutationObserver(update)
    for (let p: HTMLElement | null = el; p; p = p.parentElement)
      observer.observe(p, { attributes: true, attributeFilter: ['open', 'data-pd-root'] })
    return () => observer.disconnect()
  }, [open, anchor, container])
  return open ? host : null
}

export type Placement = 'top' | 'bottom' | 'sheet'
export function useFloatingPosition(
  anchor: Anchor,
  panel: Anchor,
  open: boolean,
  placement: Placement = 'bottom',
  gap = 6,
  matchAnchorWidth = false,
  align: 'start' | 'end' = 'start',
) {
  useLayoutEffect(() => {
    const a = anchor.current,
      p = panel.current
    if (!open || !a || !p) return
    const win = a.ownerDocument.defaultView!
    const viewport = win.visualViewport
    const update = () => {
      const rect = a.getBoundingClientRect()
      const edge = 8,
        x = viewport?.offsetLeft ?? 0,
        y = viewport?.offsetTop ?? 0
      const width = viewport?.width ?? win.innerWidth,
        height = viewport?.height ?? win.innerHeight
      const style = p.style
      style.maxWidth = Math.max(0, width - edge * 2) + 'px'
      style.maxHeight = Math.max(0, height - edge * 2) + 'px'
      if (placement === 'sheet') {
        p.dataset.placement = 'sheet'
        style.width = Math.max(0, width - 2 * edge) + 'px'
        style.left = x + edge + 'px'
        style.top = y + height - edge - p.offsetHeight + 'px'
        return
      }
      // Resolve the width before deciding whether to flip. Wrapped labels change the panel height.
      style.width = matchAnchorWidth ? rect.width + 'px' : 'max-content'
      const below = y + height - edge - rect.bottom - gap,
        above = rect.top - gap - y - edge
      const top =
        placement === 'top'
          ? above >= p.offsetHeight || above > below
          : below < p.offsetHeight && above > below
      p.dataset.placement = top ? 'top' : 'bottom'
      style.maxHeight = Math.max(0, Math.min(height - 2 * edge, top ? above : below)) + 'px'
      const rtl = win.getComputedStyle(a).direction === 'rtl'
      const left = rtl !== (align === 'end') ? rect.right - p.offsetWidth : rect.left
      style.left = Math.max(x + edge, Math.min(left, x + width - edge - p.offsetWidth)) + 'px'
      style.top =
        Math.max(
          y + edge,
          Math.min(
            top ? rect.top - gap - p.offsetHeight : rect.bottom + gap,
            y + height - edge - p.offsetHeight,
          ),
        ) + 'px'
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(a)
    observer.observe(p)
    // Re-measuring clears maxHeight momentarily and can reset the panel's own scroll position.
    const scroll = (event: Event) => {
      if (event.target === win || !p.contains(event.target as Node)) update()
    }
    win.addEventListener('scroll', scroll, true)
    win.addEventListener('resize', update)
    viewport?.addEventListener('resize', update)
    viewport?.addEventListener('scroll', update)
    return () => {
      observer.disconnect()
      win.removeEventListener('scroll', scroll, true)
      win.removeEventListener('resize', update)
      viewport?.removeEventListener('resize', update)
      viewport?.removeEventListener('scroll', update)
    }
  }, [anchor, panel, open, placement, gap, matchAnchorWidth, align])
}

export type FloatingOptions = {
  container?: HTMLElement | null
  allowSameLayerClick?: boolean
  align?: 'start' | 'end'
  onEscapeKeyDown?: (event: KeyboardEvent) => void
  placement?: Placement
  gap?: number
}
type Props = FloatingOptions &
  Omit<ComponentProps<'div'>, 'ref' | 'popover'> & {
    open: boolean
    anchor: Anchor
    onDismiss: (reason: DismissReason) => void
    matchAnchorWidth?: boolean
    focusOnOpen?: boolean
    restoreFocus?: boolean
  }
export function FloatingPanel({ open, anchor, container, ...props }: Props) {
  const host = usePortalContainer(anchor, open, container)
  const latest = useRef(props.onDismiss)
  useLayoutEffect(() => {
    latest.current = props.onDismiss
  })
  useLayoutEffect(() => {
    const dialog = anchor.current?.closest('dialog')
    if (!open || !dialog) return
    // The native close event is queued and may arrive after the host has reopened.
    const observer = new MutationObserver(() => {
      if (!dialog.open) latest.current('ancestor')
    })
    observer.observe(dialog, { attributes: true, attributeFilter: ['open'] })
    return () => observer.disconnect()
  }, [open, anchor])
  return host ? createPortal(<MountedPanel anchor={anchor} open {...props} />, host) : null
}
function MountedPanel({
  anchor,
  open,
  onDismiss,
  allowSameLayerClick,
  align,
  onEscapeKeyDown,
  placement,
  gap,
  focusOnOpen,
  matchAnchorWidth,
  restoreFocus,
  className,
  children,
  ...rest
}: Props) {
  const panel = useRef<HTMLDivElement>(null)
  useLayer({ anchor, panel, open, onDismiss, allowSameLayerClick, onEscapeKeyDown, restoreFocus })
  useLayoutEffect(() => {
    const p = panel.current!,
      a = anchor.current!
    // Keep the node inside its modal and CSS scope but outside ancestor clipping.
    if (p.showPopover && !p.matches(':popover-open')) p.showPopover()
    if (focusOnOpen)
      (
        p.querySelector<HTMLElement>('[data-pd-autofocus]') ??
        p.querySelector<HTMLElement>('input:enabled,button:enabled,[tabindex="0"]') ??
        p
      ).focus({ preventScroll: true })
    const scope = a.closest<HTMLElement>('[data-pd-root]')
    if (!scope || scope.contains(p)) return
    const inherit = () => {
      const styles = getComputedStyle(scope)
      for (const key of Array.from(styles))
        if (key.startsWith('--')) p.style.setProperty(key, styles.getPropertyValue(key))
      p.style.font = styles.font
      p.style.colorScheme = styles.colorScheme
    }
    inherit()
    const observer = new MutationObserver(inherit)
    observer.observe(scope, { attributes: true })
    const media = matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', inherit)
    return () => {
      observer.disconnect()
      media.removeEventListener('change', inherit)
    }
  }, [anchor, focusOnOpen])
  useFloatingPosition(anchor, panel, open, placement, gap, matchAnchorWidth, align)
  return (
    <div
      tabIndex={-1}
      {...rest}
      data-slot="floating-panel"
      popover="manual"
      ref={panel}
      className={[s.popup, s.floating, className].filter(Boolean).join(' ')}
    >
      {children}
    </div>
  )
}
