import { useLayoutEffect, useRef, type RefObject } from 'react'

export type DismissReason = 'escape' | 'outside' | 'back' | 'ancestor'
type Layer = {
  panel: HTMLElement
  anchor?: HTMLElement | null
  modal?: boolean
  onEscapeKeyDown?: (event: KeyboardEvent) => void
  passThrough: () => boolean
  close: (reason: DismissReason) => void
}
// Shared even when an ejected CLI component and an installed package coexist.
const key = Symbol.for('prism-design.layers.v1')
type Stack = { layers: Layer[]; dispose: () => void }
function lookup(doc: Document): Stack | undefined {
  return Reflect.get(doc, key)
}
function top(doc: Document) {
  return lookup(doc)?.layers.at(-1)
}
// A legacy native dialog may open above the shared stack without registering itself.
function covered(layer: Layer, target: EventTarget | null) {
  const dialog = (target as Element | null)?.closest?.('dialog[open]')
  return !!dialog && !dialog.contains(layer.panel) && dialog.matches(':modal')
}
export function handleBack(doc?: Document): boolean {
  const owner = doc ?? (typeof document === 'undefined' ? undefined : document)
  const layer = owner && top(owner)
  if (!layer || covered(layer, owner!.activeElement)) return false
  layer.close('back')
  return true
}
function consume(event: Event) {
  event.preventDefault()
  event.stopImmediatePropagation()
}
// Chromium may run native light dismiss *before* pointerup, after the child
// unmounts. A cancel listener in the layer stack cannot protect an unregistered host.
function protectHost(dialog: Element, id: number) {
  const original = dialog.getAttribute('closedby')
  const win = dialog.ownerDocument.defaultView
  if (original?.toLowerCase() !== 'any' || !win) return
  dialog.setAttribute('closedby', 'closerequest')
  const finish = (e: PointerEvent) => {
    if (e.pointerId === id) restore()
  }
  const restore = () => {
    observer.disconnect()
    win.removeEventListener('pointerdown', restore, true)
    win.removeEventListener('pointercancel', finish, true)
    win.removeEventListener('pointerup', finish, true)
    win.removeEventListener('blur', restore)
    if (dialog.getAttribute('closedby') === 'closerequest') dialog.setAttribute('closedby', original)
  }
  const observer = new win.MutationObserver(() => {
    if (!dialog.isConnected || !dialog.hasAttribute('open')) restore()
  })
  observer.observe(dialog.ownerDocument, { childList: true, subtree: true })
  observer.observe(dialog, { attributes: true, attributeFilter: ['open'] })
  win.addEventListener('pointerdown', restore, true)
  win.addEventListener('pointercancel', finish, true)
  win.addEventListener('pointerup', finish, true)
  win.addEventListener('blur', restore)
}
// A pointerdown that closes the last layer must still suppress the following click.
function suppressGesture(doc: Document, id: number) {
  const cancel = () => {
    doc.defaultView?.removeEventListener('blur', cancel)
    doc.defaultView?.removeEventListener('pointerdown', cancel, true)
    doc.removeEventListener('pointercancel', cancel, true)
    doc.removeEventListener('pointerup', up, true)
    doc.removeEventListener('click', click, true)
    clearTimeout(timer)
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  const up = (event: PointerEvent) => {
    if (event.pointerId !== id) return
    consume(event)
    timer = setTimeout(cancel, 1500)
  }
  const click = (event: MouseEvent) => {
    if (!event.detail) return
    consume(event)
    cancel()
  }
  doc.defaultView?.addEventListener('blur', cancel)
  doc.defaultView?.addEventListener('pointerdown', cancel, true)
  doc.addEventListener('pointercancel', cancel, true)
  doc.addEventListener('pointerup', up, true)
  doc.addEventListener('click', click, true)
}
function install(doc: Document) {
  const layers: Layer[] = []
  const escape = (event: KeyboardEvent) => {
    const layer = top(doc)
    if (
      !layer ||
      event.key !== 'Escape' ||
      covered(layer, event.target) ||
      event.defaultPrevented ||
      event.isComposing ||
      event.keyCode === 229
    )
      return
    if (!event.repeat) layer.onEscapeKeyDown?.(event)
    const handled = event.defaultPrevented
    consume(event)
    if (!event.repeat && !handled && top(doc) === layer) layer.close('escape')
  }
  const cancel = (event: Event) => {
    const layer = top(doc)
    if (!layer || event.defaultPrevented || event.target !== layer.panel.closest('dialog[open]')) return
    // A native modal owns its cancel handler. A panel above it receives
    // the same veto opportunity as it would for a keyboard Escape.
    if (layer.modal) return
    const key = new doc.defaultView!.KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
    layer.onEscapeKeyDown?.(key)
    consume(event)
    if (!key.defaultPrevented && top(doc) === layer) layer.close('escape')
  }
  const outside = (event: PointerEvent) => {
    const layer = top(doc)
    if (!layer || layer.modal || event.defaultPrevented || event.button !== 0) return
    const path = event.composedPath()
    if (covered(layer, event.target)) return
    if (path.includes(layer.panel) || (layer.anchor && path.includes(layer.anchor))) return
    const modal = layer.panel.closest('dialog[open]')
    const target = path[0] as HTMLElement
    if (!layer.passThrough() || target.closest?.('dialog[open]') !== modal || target === modal) {
      consume(event)
      if (modal && target === modal) protectHost(modal, event.pointerId)
      suppressGesture(doc, event.pointerId)
    }
    layer.close('outside')
  }
  doc.addEventListener('keydown', escape, true)
  doc.addEventListener('cancel', cancel, true)
  doc.addEventListener('pointerdown', outside, true)
  const stack: Stack = {
    layers,
    dispose() {
      doc.removeEventListener('keydown', escape, true)
      doc.removeEventListener('cancel', cancel, true)
      doc.removeEventListener('pointerdown', outside, true)
      Reflect.deleteProperty(doc, key)
    },
  }
  Reflect.set(doc, key, stack)
  return stack
}

export function useLayer(options: {
  open: boolean
  panel: RefObject<HTMLElement | null>
  anchor?: RefObject<HTMLElement | null>
  onDismiss: (reason: DismissReason) => void
  modal?: boolean
  allowSameLayerClick?: boolean
  /** Call preventDefault() to consume Escape in a nested editor. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void
  /** Optional focus destination when the anchor is a compound trigger. */
  returnFocusRef?: RefObject<HTMLElement | null>
  restoreFocus?: boolean
}) {
  const { open, panel, anchor, modal } = options
  const latest = useRef(options)
  useLayoutEffect(() => {
    latest.current = options
  })
  useLayoutEffect(() => {
    const el = panel.current
    if (!open || !el) return
    const doc = el.ownerDocument
    const stack = lookup(doc) ?? install(doc)
    const trigger = anchor?.current
    let restore = true
    const layer: Layer = {
      panel: el,
      anchor: trigger,
      modal,
      onEscapeKeyDown: (e) => latest.current.onEscapeKeyDown?.(e),
      passThrough: () => !!latest.current.allowSameLayerClick,
      close(reason) {
        restore = reason !== 'outside' || !latest.current.allowSameLayerClick
        latest.current.onDismiss(reason)
      },
    }
    // On initial mount descendant effects can register before their parent.
    const child = stack.layers.findIndex((item) => el.contains(item.anchor ?? item.panel))
    if (child < 0) stack.layers.push(layer)
    else stack.layers.splice(child, 0, layer)
    return () => {
      const last = top(doc) === layer
      stack.layers.splice(stack.layers.indexOf(layer), 1)
      if (!stack.layers.length) stack.dispose()
      const target = latest.current.returnFocusRef ? latest.current.returnFocusRef.current : trigger
      if (
        last &&
        restore &&
        latest.current.restoreFocus !== false &&
        target?.isConnected &&
        target.ownerDocument === doc
      ) {
        if (!latest.current.returnFocusRef) target.focus({ preventScroll: true })
        else {
          // React can restore the previously focused sibling during portal removal.
          const previous = doc.activeElement,
            parent = top(doc)
          queueMicrotask(() => {
            if (
              target.isConnected &&
              top(doc) === parent &&
              (doc.activeElement === previous || doc.activeElement === doc.body)
            )
              target.focus({ preventScroll: true })
          })
        }
      }
    }
  }, [open, panel, anchor, modal])
}
