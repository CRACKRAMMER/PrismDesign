import { useLayoutEffect, useState, useRef, type RefObject, type ComponentProps } from 'react'
import { createPortal } from 'react-dom'
import { useLayer, type DismissReason } from '@crackrammer/prism-design-headless'
import s from './ui.module.css'

type Anchor = RefObject<HTMLElement | null>
function parent(el: Element): Element | null {
  return el.assignedSlot ?? el.parentElement ?? (el.getRootNode() as ShadowRoot).host ?? null
}
function closest(el: Element, selector: string) {
  for (let p: Element | null = el; p; p = parent(p)) if (p.matches(selector)) return p as HTMLElement
  return null
}
function within(el: Element, ancestor: Element) {
  for (let p: Element | null = el; p; p = parent(p)) if (p === ancestor) return true
  return false
}
export function resolvePortalContainer(trigger: HTMLElement, container?: HTMLElement | null) {
  const modal = closest(trigger, 'dialog:is([open],[data-pd-modal-active])')
  const scope = closest(trigger, '[data-pd-root]')
  if (
    container?.isConnected &&
    container.ownerDocument === trigger.ownerDocument &&
    (!modal || within(container, modal))
  )
    return container
  if (modal && (!scope || !within(scope, modal))) return modal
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
      setHost(
        closest(el, 'dialog:not([open]):not([data-pd-modal-active])')
          ? null
          : resolvePortalContainer(el, container),
      )
    update()
    const observer = new MutationObserver(update)
    for (let p: Element | null = el; p; p = parent(p))
      observer.observe(p, {
        attributes: true,
        attributeFilter: ['open', 'data-pd-root', 'data-pd-modal-active'],
      })
    return () => observer.disconnect()
  }, [open, anchor, container])
  return open ? host : null
}

export type Placement = 'top' | 'bottom' | 'sheet'
export type FloatingBounds = {
  /** Minimum distance to the visual viewport edge, in px. Defaults to 8. */
  viewportPadding?: number
  /** Flip when the preferred side has less space than this. Defaults to panel height. */
  flipThreshold?: number
  /** Minimum width in px when matching the trigger, still limited by the viewport. */
  minWidth?: number
  /** Height cap in px, applied before measuring for a flip. */
  maxHeight?: number
}
function pixels(value: number | undefined, fallback: number) {
  return value !== undefined && Number.isFinite(value) && value >= 0 ? value : fallback
}
export function useFloatingPosition(
  anchor: Anchor,
  panel: Anchor,
  open: boolean,
  placement: Placement = 'bottom',
  gap = 6,
  matchAnchorWidth = false,
  align: 'start' | 'end' = 'start',
  { viewportPadding, flipThreshold, minWidth, maxHeight }: FloatingBounds = {},
) {
  useLayoutEffect(() => {
    const a = anchor.current,
      p = panel.current
    if (!open || !a || !p) return
    const win = a.ownerDocument.defaultView!
    const viewport = win.visualViewport
    const update = () => {
      const rect = a.getBoundingClientRect()
      const padding = pixels(viewportPadding, 8),
        x = viewport?.offsetLeft ?? 0,
        y = viewport?.offsetTop ?? 0
      const width = viewport?.width ?? win.innerWidth,
        height = viewport?.height ?? win.innerHeight
      if (width <= 0 || height <= 0) return
      const edge = Math.min(padding, width / 2, height / 2)
      const limit = Math.min(height - edge * 2, pixels(maxHeight, Infinity))
      const style = p.style
      style.maxWidth = Math.max(0, width - edge * 2) + 'px'
      style.setProperty('--pd-panel-limit', style.maxWidth)
      if (placement === 'sheet') {
        style.maxHeight = limit + 'px'
        p.dataset.placement = 'sheet'
        style.width = Math.max(0, width - 2 * edge) + 'px'
        style.left = x + edge + 'px'
        style.top = y + height - edge - p.offsetHeight + 'px'
        return
      }
      // Resolve the width before deciding whether to flip. Wrapped labels change the panel height.
      style.width = matchAnchorWidth ? Math.max(rect.width, pixels(minWidth, 0)) + 'px' : 'max-content'
      const below = y + height - edge - rect.bottom - gap,
        above = rect.top - gap - y - edge
      const natural = Math.max(p.offsetHeight, p.scrollHeight + p.offsetHeight - p.clientHeight)
      const threshold = pixels(flipThreshold, Math.min(limit, natural))
      const top =
        placement === 'top' ? above >= threshold || above > below : below < threshold && above > below
      p.dataset.placement = top ? 'top' : 'bottom'
      style.maxHeight = Math.max(0, Math.min(limit, top ? above : below)) + 'px'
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
    // Size changes can resize the observed panel again. Keep synchronous initial
    // placement but coalesce observer-driven writes outside the delivery cycle.
    let frame: number | undefined
    const observer = new win.ResizeObserver(() => {
      frame ??= win.requestAnimationFrame(() => {
        frame = undefined
        update()
      })
    })
    observer.observe(a)
    observer.observe(p)
    // Re-measuring clears maxHeight momentarily and can reset the panel's own scroll position.
    const scroll = (event: Event) => {
      if (!event.composedPath().includes(p)) update()
    }
    a.ownerDocument.addEventListener('visibilitychange', update)
    win.addEventListener('scroll', scroll, true)
    win.addEventListener('resize', update)
    viewport?.addEventListener('resize', update)
    viewport?.addEventListener('scroll', update)
    return () => {
      if (frame !== undefined) win.cancelAnimationFrame(frame)
      observer.disconnect()
      a.ownerDocument.removeEventListener('visibilitychange', update)
      win.removeEventListener('scroll', scroll, true)
      win.removeEventListener('resize', update)
      viewport?.removeEventListener('resize', update)
      viewport?.removeEventListener('scroll', update)
    }
  }, [
    anchor,
    panel,
    open,
    placement,
    gap,
    matchAnchorWidth,
    align,
    viewportPadding,
    flipThreshold,
    minWidth,
    maxHeight,
  ])
}

export type FloatingOptions = FloatingBounds & {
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
    returnFocusRef?: Anchor
  }
export function FloatingPanel({ open, anchor, container, ...props }: Props) {
  const host = usePortalContainer(anchor, open, container)
  const latest = useRef(props.onDismiss)
  useLayoutEffect(() => {
    latest.current = props.onDismiss
  })
  useLayoutEffect(() => {
    const node = anchor.current
    if (!open || !node) return
    const dialogs: HTMLDialogElement[] = []
    const observer = new node.ownerDocument.defaultView!.MutationObserver(() => {
      if (dialogs.some((el) => !el.open && !el.hasAttribute('data-pd-modal-active')))
        latest.current('ancestor')
    })
    for (let el: HTMLElement | null = node; el; el = el.parentElement) {
      if (el.tagName !== 'DIALOG') continue
      dialogs.push(el as HTMLDialogElement)
      observer.observe(el, { attributes: true, attributeFilter: ['open', 'data-pd-modal-active'] })
    }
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
  viewportPadding,
  flipThreshold,
  minWidth,
  maxHeight,
  matchAnchorWidth,
  restoreFocus,
  returnFocusRef,
  className,
  children,
  ...rest
}: Props) {
  const panel = useRef<HTMLDivElement>(null)
  useLayer({
    anchor,
    panel,
    open,
    onDismiss,
    allowSameLayerClick,
    onEscapeKeyDown,
    restoreFocus,
    returnFocusRef,
  })
  useLayoutEffect(() => {
    const p = panel.current!,
      a = anchor.current!
    // Keep the node inside its modal and CSS scope but outside ancestor clipping.
    if (p.showPopover && !p.matches(':popover-open')) p.showPopover()
    if (focusOnOpen)
      (
        p.querySelector<HTMLElement>('[data-pd-autofocus]') ??
        p.querySelector<HTMLElement>(
          'input:enabled,button:enabled,textarea:enabled,select:enabled,a[href],[tabindex="0"]',
        ) ??
        p
      ).focus({ preventScroll: true })
    const scope = a.closest<HTMLElement>('[data-pd-root]')
    if (!scope || scope.contains(p)) return
    const win = scope.ownerDocument.defaultView!
    const inherited = new Set<string>()
    const inherit = () => {
      const styles = win.getComputedStyle(scope)
      const keys = new Set(
        Array.from(styles).filter((k) => k.startsWith('--') && k !== '--pd-panel-limit'),
      )
      for (const key of inherited)
        if (!keys.has(key)) {
          p.style.removeProperty(key)
          inherited.delete(key)
        }
      for (const key of keys) {
        p.style.setProperty(key, styles.getPropertyValue(key))
        inherited.add(key)
      }
      p.style.font = styles.font
      p.style.colorScheme = styles.colorScheme
    }
    inherit()
    const observer = new MutationObserver(inherit)
    observer.observe(scope, { attributes: true })
    const media = win.matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', inherit)
    return () => {
      observer.disconnect()
      media.removeEventListener('change', inherit)
    }
  }, [anchor, focusOnOpen])
  useFloatingPosition(anchor, panel, open, placement, gap, matchAnchorWidth, align, {
    viewportPadding,
    flipThreshold,
    minWidth,
    maxHeight,
  })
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
