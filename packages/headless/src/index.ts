import { useLayer, type DismissReason } from './layers'
export { useLayer, handleBack, type DismissReason } from './layers'
import {
  useState,
  useMemo,
  useCallback,
  useLayoutEffect,
  useRef,
  useId,
  type KeyboardEvent,
  type FormEvent,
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
  const [element, setElement] = useState<HTMLDialogElement | null>(null)
  const attach = useCallback((node: HTMLDialogElement | null) => {
    ref.current = node
    setElement(node)
  }, [])
  const pending = useRef(false)
  const cycle = useRef(0)
  const change = useCallback(
    (next: boolean, reason: DialogReason = 'programmatic', returnValue?: string) => {
      if (next === visible || pending.current) return
      const commit = () => {
        if (!next && ref.current && returnValue !== undefined) ref.current.returnValue = returnValue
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
  const [ready, setReady] = useState<HTMLDialogElement | null>(null)
  useLayoutEffect(() => {
    const el = element
    if (!visible || !el) {
      setReady(null)
      return
    }
    const update = () =>
      setReady(el.parentElement?.closest('dialog:not([open]):not([data-pd-modal-active])') ? null : el)
    update()
    const observer = new MutationObserver(update)
    for (let p = el.parentElement; p; p = p.parentElement)
      if (p.tagName === 'DIALOG')
        observer.observe(p, { attributes: true, attributeFilter: ['open', 'data-pd-modal-active'] })
    return () => observer.disconnect()
  }, [visible, element])
  // Route imperative close requests through the same guard *before* the
  // native element removes open and tears down nested modal state.
  const promotion = useRef<MutationObserver | null>(null)
  const request = useRef(change)
  useLayoutEffect(() => {
    request.current = change
  })
  const active = visible && !!element && ready === element
  useLayer({ open: active, panel: ref, modal: true, onDismiss: (reason) => change(false, reason) })
  useLayoutEffect(() => {
    const el = ref.current
    if (!active || !el) return
    const restore = el.ownerDocument.activeElement
    if (!el.open) el.showModal()
    // Native close events arrive after the open mutation. Keep descendants
    // attached until their owner has actually committed a dismissal.
    el.setAttribute('data-pd-modal-active', '')
    const release = acquire(el.ownerDocument)
    const own = Object.getOwnPropertyDescriptor(el, 'close')
    const close = (result?: string) => {
      if (!el.open) return
      request.current(false, 'programmatic', result)
    }
    el.close = close
    return () => {
      cycle.current++
      pending.current = false
      promotion.current?.disconnect()
      promotion.current = null
      el.removeAttribute('data-pd-modal-active')
      release()
      if (el.close === close) {
        if (own) Object.defineProperty(el, 'close', own)
        else Reflect.deleteProperty(el, 'close')
      }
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
      ref: attach,
      id,
      onSubmit: (event: FormEvent<HTMLDialogElement>) => {
        const form = event.target as HTMLFormElement
        if (event.defaultPrevented || form.closest('dialog') !== event.currentTarget) return
        const submitter = (event.nativeEvent as SubmitEvent).submitter
        const method = submitter?.getAttribute('formmethod') ?? form.method
        if (method.toLowerCase() !== 'dialog') return
        event.preventDefault()
        change(false, 'action', submitter?.getAttribute('value') ?? undefined)
      },
      onClose: (event: { currentTarget: HTMLDialogElement; target: EventTarget }) => {
        const el = event.currentTarget
        // close() itself cannot be cancelled. Restore the modal while the owner
        // or async guard decides, ignoring stale native events after a reopen.
        if (!active || el !== event.target || el.open || !el.isConnected) return
        if (el.querySelector('dialog:modal')) {
          // Do not place the parent above its still-active child. Restore
          // modality when the final descendant leaves the native top layer.
          el.show()
          promotion.current?.disconnect()
          const observer = new MutationObserver(() => {
            if (!el.open || el.querySelector('dialog:modal')) return
            observer.disconnect()
            if (el.matches(':modal') || !el.isConnected) return
            el.ownerDocument.defaultView!.HTMLDialogElement.prototype.close.call(el)
            el.showModal()
          })
          observer.observe(el, {
            subtree: true,
            attributes: true,
            attributeFilter: ['open'],
            childList: true,
          })
          promotion.current = observer
        } else el.showModal()
        change(false, 'programmatic')
      },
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
  const [requested, choose] = useControllable<T | undefined>(
    value,
    defaultValue ?? available[0]?.value,
    (v) => {
      if (v !== undefined) onChange?.(v)
    },
  )
  const active = available.find((x) => x.value === requested) ?? available[0]
  // Async options can arrive after mount or remove the previous choice.
  const selected = value === undefined ? active?.value : requested
  function props(item: Choice<T>) {
    return {
      type: 'button' as const,
      role: 'radio',
      disabled: item.disabled,
      'aria-checked': selected === item.value,
      tabIndex: item.value === active?.value ? 0 : -1,
      onClick: () => {
        if (!item.disabled && item.value !== selected) choose(item.value)
      },
      onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => {
        if (e.altKey || e.ctrlKey || e.metaKey || e.nativeEvent.isComposing || e.keyCode === 229) return
        const i = available.findIndex((option) => option.value === item.value),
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
        if (available[j].value !== selected) choose(available[j].value)
        e.currentTarget.parentElement
          ?.querySelectorAll<HTMLButtonElement>(':scope > button[role="radio"]:enabled')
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
    allowSameLayerClick: true,
    onDismiss: (reason) => {
      close()
      if (reason === 'escape' || reason === 'back') ref.current?.querySelector('button')?.focus()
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
  filterSort?: (a: ListChoice, b: ListChoice, query: string) => number
  maxCount?: number
  tags?: boolean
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
  filterSort,
  maxCount,
  tags,
}: SelectionProps) {
  const [selected, setSelected] = useControllable(value, defaultValue, onChange)
  const [search, setSearch] = useControllable(query, defaultQuery, onQueryChange)
  const [cursor, activate] = useState<string>()
  const limit = Number.isFinite(maxCount) ? Math.max(0, Math.floor(maxCount!)) : Infinity
  const custom = tags && multiple
  // Virtual scrolling only changes the window. Keep searching, sorting and
  // group construction independent of scroll events and cursor movement.
  const { checked, choices, proposed, canCreate, blocked, groups, available, flat } = useMemo(() => {
    const checked = new Set(selected)
    const needle = search.trim().toLocaleLowerCase()
    const choices = [...options]
    const known = new Set(options.map((o) => o.value))
    if (custom) for (const key of selected) if (!known.has(key)) choices.push({ value: key, label: key })
    const proposed = search.trim()
    const canCreate =
      custom &&
      proposed &&
      !checked.has(proposed) &&
      !known.has(proposed) &&
      !options.some((o) => o.label.toLocaleLowerCase() === needle)

    const blocked = (o: ListChoice) =>
      !!o.disabled || !!(multiple && !checked.has(o.value) && checked.size >= limit)
    const groups = new Map<string, ListChoice[]>()
    if (canCreate) groups.set('', [{ value: proposed, label: proposed }])
    const matches = choices.filter((item) =>
      filter
        ? filter(item, search)
        : [item.label, item.description, item.group].some((s) =>
            s?.toLocaleLowerCase().includes(needle),
          ),
    )
    if (filterSort) matches.sort((a, b) => filterSort(a, b, search))
    for (const item of matches) {
      const key = item.group ?? ''
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key)!.push(item)
    }
    const flat = Array.from(groups.values()).flat()
    const available = flat.filter((item) => !blocked(item))

    return { checked, choices, proposed, canCreate, blocked, groups, available, flat }
  }, [options, selected, search, filter, filterSort, limit, custom, multiple])
  // Some IMEs emit both compositionend and input for a single commit.
  // Deduplicate a repeated selection until React commits the new snapshot.
  const submitted = useRef<string[] | undefined>(undefined)
  useLayoutEffect(() => {
    submitted.current = undefined
  })
  function addTokens(tokens: string[]) {
    if (!custom) return 0
    const next = new Set(selected)
    let consumed = 0
    for (const token of tokens) {
      const key = token.trim()
      if (key && next.size >= limit) break
      consumed++
      if (!key) continue
      const item =
        options.find((o) => o.value === key) ??
        options.find((o) => o.label === key) ??
        options.find((o) => o.label.toLocaleLowerCase() === key.toLocaleLowerCase())
      if (!item?.disabled) next.add(item?.value ?? key)
    }
    if (next.size === checked.size) return consumed
    const values = [...next]
    if (
      submitted.current?.length === values.length &&
      values.every((v, i) => submitted.current?.[i] === v)
    )
      return consumed
    submitted.current = values
    setSelected(values)
    return consumed
  }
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
    const keys = flat
      .filter((o) => !o.disabled && (!canCreate || o.value !== proposed))
      .filter(
        (o) => (group === undefined || (o.group ?? '') === group) && (!allowed || allowed.has(o.value)),
      )
      .map((o) => o.value)
    const n = keys.filter((k) => checked.has(k)).length
    const all = n > 0 && n === keys.length
    return {
      checked: all,
      indeterminate: n > 0 && !all,
      disabled: !keys.length || !multiple || (!all && checked.size >= limit && !n),
      onChange() {
        if (!multiple || !keys.length) return
        const result = new Set(selected)
        for (const key of keys)
          if (all || (checked.size >= limit && n > 0)) result.delete(key)
          else if (result.size < limit) result.add(key)
        if (result.size !== checked.size) setSelected([...result])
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
  return {
    flat,
    groups,
    choices,
    blocked,
    addTokens,
    active,
    activate,
    selected,
    checked,
    toggle,
    batch,
    search,
    setSearch,
    navigate,
  }
}
