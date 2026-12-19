import { useCallback, type KeyboardEvent } from 'react'
export function shortcutKey(e: KeyboardEvent | globalThis.KeyboardEvent) {
  return [
    e.ctrlKey && 'Ctrl',
    e.metaKey && 'Meta',
    e.altKey && 'Alt',
    e.shiftKey && 'Shift',
    e.key.length === 1 ? e.key.toUpperCase() : e.key,
  ]
    .filter(Boolean)
    .join('+')
}
// Bind at the desired focus scope. Returning an event handler avoids global listeners.
export function useShortcuts(bindings: Readonly<Record<string, () => void>>) {
  return useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      const target = event.target as HTMLElement
      if (
        event.defaultPrevented ||
        event.nativeEvent.isComposing ||
        event.nativeEvent.keyCode === 229 ||
        target.isContentEditable ||
        target.closest('input,textarea,select,[role=textbox]')
      )
        return
      const key = shortcutKey(event)
      if (!Object.hasOwn(bindings, key)) return
      event.preventDefault()
      event.stopPropagation()
      bindings[key]()
    },
    [bindings],
  )
}
