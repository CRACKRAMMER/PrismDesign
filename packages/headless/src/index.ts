import { useLayer, type DismissReason } from './layers'
export { useLayer, handleBack, type DismissReason } from './layers'
import {
  useState,
  useCallback,
  useLayoutEffect,
  useRef,
  useId,
  type KeyboardEvent,
  type RefObject,
} from 'react'
export function useControllable<T>(value: T | undefined, initial: T, onChange?: (next: T) => void) {
  const [local, set] = useState(initial)
  return [
    value === undefined ? local : value,
    useCallback(
      (next: T) => {
        if (value === undefined) set(next)
        onChange?.(next)
      },
      [value, onChange],
    ),
  ] as const
}
export type DialogReason = DismissReason | 'action' | 'trigger' | 'programmatic' | 'swipe'
export type DialogState = {
  beforeClose?: (reason: DialogReason) => boolean | Promise<boolean>
  onCloseError?: (error: unknown) => void
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean, info: { reason: DialogReason }) => void
}
const lockKey = Symbol.for('prism-design.scroll-lock.v1')
function acquire(doc: Document) {
  const state: { count: number; overflow: string } = Reflect.get(doc, lockKey) ?? {
    count: 0,
    overflow: doc.documentElement.style.overflow,
  }
  if (!state.count++) doc.documentElement.style.overflow = 'hidden'
  Reflect.set(doc, lockKey, state)
  return () => {
    if (!--state.count) {
      doc.documentElement.style.overflow = state.overflow
      Reflect.deleteProperty(doc, lockKey)
    }
  }
}
export function useDialog({
  open,
  defaultOpen = false,
  onOpenChange,
  beforeClose,
  onCloseError,
}: DialogState = {}) {
  const [visible, set] = useControllable(open, defaultOpen)
  const ref = useRef<HTMLDialogElement>(null),
    id = useId()
  const pending = useRef(false)
  const cycle = useRef(0)
  const change = useCallback(
    (next: boolean, reason: DialogReason = 'programmatic') => {
      if (next === visible || pending.current) return
      const commit = () => {
        set(next)
        onOpenChange?.(next, { reason })
      }
      if (next || !beforeClose) return commit()
      const ticket = cycle.current
      pending.current = true
      const finish = (allowed: boolean) => {
        if (ticket !== cycle.current) return
        pending.current = false
        if (allowed) commit()
      }
      const fail = (error: unknown) => {
        if (ticket !== cycle.current) return
        finish(false)
        onCloseError?.(error)
      }
      let result: boolean | Promise<boolean>
      try {
        result = beforeClose(reason)
      } catch (error) {
        fail(error)
        return
      }
      if (typeof result === 'boolean') finish(result)
      else void result.then(finish, fail)
    },
    [visible, set, onOpenChange, beforeClose, onCloseError],
  )
  // A nested modal can mount before the parent's showModal layout effect.
  const [ready, setReady] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!visible || !el) {
      setReady(false)
      return
    }
    const update = () => setReady(!el.parentElement?.closest('dialog:not([open])'))
    update()
    const observer = new MutationObserver(update)
    for (let p = el.parentElement; p; p = p.parentElement)
      if (p.tagName === 'DIALOG') observer.observe(p, { attributes: true, attributeFilter: ['open'] })
    return () => observer.disconnect()
  }, [visible])
  const active = visible && ready
  useLayer({ open: active, panel: ref, modal: true, onDismiss: (reason) => change(false, reason) })
  useLayoutEffect(() => {
    const el = ref.current
    if (!active || !el) return
    const restore = el.ownerDocument.activeElement
    if (!el.open) el.showModal()
    const release = acquire(el.ownerDocument)
    return () => {
      cycle.current++
      pending.current = false
      release()
      if (el.open) el.close()
      if (restore instanceof HTMLElement && restore.isConnected) restore.focus({ preventScroll: true })
    }
  }, [active])
  return {
    visible,
    change,
    id,
    ref,
    dialogProps: {
      ref,
      id,
      onCancel: (event: { preventDefault: () => void }) => {
        event.preventDefault()
        change(false, 'escape')
      },
    },
  }
}
export type Choice<T extends string = string> = { value: T; label: React.ReactNode; disabled?: boolean }
export type ChoiceProps<T extends string = string> = {
  options: readonly Choice<T>[]
  value?: T
  defaultValue?: T
  onChange?: (v: T) => void
}
export function useSegmented<T extends string>({
  options,
  value,
  defaultValue,
  onChange,
}: ChoiceProps<T>) {
  const available = options.filter((x) => !x.disabled)
  const [selected, choose] = useControllable<T | undefined>(
    value,
    defaultValue ?? available[0]?.value,
    (v) => {
      if (v !== undefined) onChange?.(v)
    },
  )
  const active = available.find((x) => x.value === selected) ?? available[0]
  function props(item: Choice<T>) {
    return {
      type: 'button' as const,
      role: 'radio',
      disabled: item.disabled,
      'aria-checked': selected === item.value,
      tabIndex: item.value === active?.value ? 0 : -1,
      onClick: () => choose(item.value),
      onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => {
        const i = available.indexOf(item),
          n = available.length,
          rtl = getComputedStyle(e.currentTarget).direction === 'rtl'
        const to = (
          {
            ArrowRight: i + (rtl ? -1 : 1),
            ArrowDown: i + 1,
            ArrowLeft: i + (rtl ? 1 : -1),
            ArrowUp: i - 1,
            Home: 0,
            End: n - 1,
          } as Record<string, number>
        )[e.key]
        if (to === undefined || !n) return
        e.preventDefault()
        const j = (to + n) % n
        choose(available[j].value)
        e.currentTarget.parentElement
          ?.querySelectorAll<HTMLButtonElement>(':scope > button:enabled')
          [j]?.focus()
      },
    }
  }
  return { selected, choose, props }
}
export function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useLayer({
    panel: ref,
    open,
    onDismiss: () => {
      close()
      ref.current?.querySelector('button')?.focus()
    },
  })
}

export type ListChoice = {
  value: string
  label: string
  description?: string
  group?: string
  disabled?: boolean
}
export type SelectionProps = {
  options: readonly ListChoice[]
  multiple?: boolean
  value?: string[]
  defaultValue?: string[]
  onChange?: (keys: string[]) => void
  query?: string
  defaultQuery?: string
  onQueryChange?: (query: string) => void
  bulkValues?: readonly string[]
  filter?: (item: ListChoice, query: string) => boolean
}
export function useSelection({
  options,
  multiple,
  value,
  defaultValue = [],
  onChange,
  query,
  defaultQuery = '',
  onQueryChange,
  bulkValues,
  filter,
}: SelectionProps) {
  const [selected, setSelected] = useControllable(value, defaultValue, onChange)
  const [search, setSearch] = useControllable(query, defaultQuery, onQueryChange)
  const [cursor, activate] = useState<string>()
  const checked = new Set(selected)
  const needle = search.trim().toLocaleLowerCase()
  const groups = new Map<string, ListChoice[]>()
  for (const item of options) {
    const matches = filter
      ? filter(item, search)
      : [item.label, item.description, item.group].some((s) => s?.toLocaleLowerCase().includes(needle))
    if (!matches) continue
    const key = item.group ?? ''
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(item)
  }
  const available = Array.from(groups.values())
    .flat()
    .filter((item) => !item.disabled)
  const active =
    available.find((o) => o.value === cursor) ??
    available.find((o) => checked.has(o.value)) ??
    available[0]
  function toggle(key: string) {
    if (!available.some((o) => o.value === key)) return
    activate(key)
    if (!multiple) {
      if (selected.length !== 1 || !checked.has(key)) setSelected([key])
    } else setSelected(checked.has(key) ? selected.filter((v) => v !== key) : [...selected, key])
  }
  const allowed = bulkValues && new Set(bulkValues)
  function batch(group?: string) {
    const keys = available
      .filter(
        (o) => (group === undefined || (o.group ?? '') === group) && (!allowed || allowed.has(o.value)),
      )
      .map((o) => o.value)
    const n = keys.filter((k) => checked.has(k)).length
    const all = n > 0 && n === keys.length
    return {
      checked: all,
      indeterminate: n > 0 && !all,
      disabled: !keys.length || !multiple,
      onChange() {
        if (!multiple || !keys.length) return
        const result = new Set(selected)
        for (const key of keys)
          if (all) result.delete(key)
          else result.add(key)
        setSelected([...result])
      },
    }
  }
  function navigate(e: KeyboardEvent<HTMLElement>) {
    if (e.nativeEvent.isComposing || e.keyCode === 229 || e.altKey || e.ctrlKey || e.metaKey) return
    const n = available.length,
      index = active ? available.indexOf(active) : -1
    const to = (
      { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: n - 1 } as Record<string, number>
    )[e.key]
    if (to === undefined || !n) return
    e.preventDefault()
    activate(available[(to + n) % n].value)
  }
  return { groups, active, activate, selected, checked, toggle, batch, search, setSearch, navigate }
}
