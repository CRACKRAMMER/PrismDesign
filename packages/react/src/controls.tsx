import { styled, type Part } from './appearance'
import { InternalCheckbox as Checkbox } from './checkbox'

import { CalendarGrid } from './pickers'
import { Suggestions } from './suggestions'
import { ActionIcon } from './inline-action'
import { useAppearance, type Appearance } from './appearance'
import { SelectionList, InternalList } from './selection-list'
import { FloatingPanel, type FloatingOptions } from './floating'
import { useMessages } from './locale'
import { useTheme } from './theme'
import * as R from 'react'
import { useControllable, useDismiss, useLayer, type Choice } from '@crackrammer/prism-design-headless'
import { InternalInput as Input } from './input'
import { InternalButton as Button } from './button'
import { InternalFlex as Flex, InternalEmpty as Empty } from './basic'
import s from './ui.module.css'
type Child = R.ReactNode
type Items = { items: Choice[]; value?: string; onChange?: (next: string) => void; label?: string }
export type SelectProps = Omit<R.ComponentProps<'select'>, 'size'> &
  Appearance<'Select'> & { options?: Choice[]; htmlSize?: number }
function NativeSelect({ htmlSize, options, className, ...props }: SelectProps) {
  const { attrs, rest: p } = useAppearance('Select', props)
  return (
    <select
      {...p}
      {...attrs}
      size={htmlSize}
      data-slot="select"
      className={[s.input, className].filter(Boolean).join(' ')}
    >
      {p.children ??
        options?.map((x) => (
          <option key={x.value} value={x.value} disabled={x.disabled}>
            {x.label}
          </option>
        ))}
    </select>
  )
}
export const Select = Object.assign(NativeSelect, { List: SelectionList })
export const Combobox = styled('Combobox', Suggestions)
function Mentions({
  skin,
  users,
  value,
  defaultValue = '',
  onChange,
}: {
  users: string[]
  value?: string
  defaultValue?: string
  onChange?: (text: string) => void
} & Part) {
  const [text, set] = useControllable(value, defaultValue, onChange)
  const [caret, move] = R.useState<number | null>(null)
  const [composing, compose] = R.useState(false)
  const [active, activate] = R.useState(-1)
  const list = R.useRef<HTMLDivElement>(null)
  const id = R.useId()
  const t = useMessages()
  const input = R.useRef<HTMLInputElement>(null)
  const pending = R.useRef<{ text: string; caret: number } | null>(null)
  R.useLayoutEffect(() => {
    const next = pending.current
    pending.current = null
    if (!next || next.text !== text) return
    input.current?.focus()
    input.current?.setSelectionRange(next.caret, next.caret)
  })
  const pos = Math.min(caret ?? text.length, text.length)
  const match = text.slice(0, pos).match(/@([^\s@]*)$/)
  const choices =
    match && !composing
      ? users.filter((x) => x.toLocaleLowerCase().startsWith(match[1].toLocaleLowerCase()))
      : []
  const index = Math.min(active, choices.length - 1)
  const open = index >= 0
  useLayer({
    open,
    panel: list,
    anchor: input,
    restoreFocus: false,
    allowSameLayerClick: true,
    onDismiss: () => activate(-1),
  })
  R.useLayoutEffect(() => {
    list.current?.children[index]?.scrollIntoView({ block: 'nearest' })
  }, [index])
  function locate(field: HTMLInputElement) {
    move(field.selectionStart)
    activate(field.selectionStart === field.selectionEnd ? 0 : -1)
  }
  function choose(user: string) {
    if (!match) return
    const tail = text.slice(pos).replace(/^[^\s@,，。!?！？:：;；]*/, '')
    const prefix = text.slice(0, pos - match[0].length) + '@' + user + ' '
    const next = prefix + tail.replace(/^ /, '')
    pending.current = { text: next, caret: prefix.length }
    activate(-1)
    move(prefix.length)
    set(next)
  }
  return (
    <Flex vertical>
      <Input
        {...skin}
        ref={input}
        value={text}
        placeholder={t.mention}
        role="combobox"
        aria-label={t.mention}
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? id + '-' + index : undefined}
        onBlur={() => activate(-1)}
        onFocus={(e) => locate(e.currentTarget)}
        onSelect={(e) => locate(e.currentTarget)}
        onCompositionStart={() => compose(true)}
        onCompositionEnd={(e) => {
          compose(false)
          locate(e.currentTarget)
        }}
        onKeyDown={(e) => {
          if (composing || e.nativeEvent.isComposing || e.keyCode === 229 || !choices.length) return
          if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return
          if (open && e.key === 'Enter') {
            e.preventDefault()
            if (!e.repeat) choose(choices[index])
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            const next = e.key === 'ArrowDown' ? index + 1 : Math.max(index, 0) - 1
            activate((next + choices.length) % choices.length)
          }
        }}
        onChange={(e) => {
          locate(e.currentTarget)
          set(e.currentTarget.value)
        }}
      />
      {open && (
        <div ref={list} id={id} className={s.options} role="listbox" aria-label={t.mention}>
          {choices.map((x, i) => (
            <div
              key={i}
              role="option"
              id={id + '-' + i}
              aria-selected={index === i}
              data-active={index === i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(x)}
            >
              {x}
            </div>
          ))}
        </div>
      )}
    </Flex>
  )
}
function Calendar({
  skin,
  month,
  value,
  onChange,
}: {
  month: string
  value?: string
  onChange?: (date: string) => void
} & Part) {
  return (
    <div {...skin}>
      <b>{month}</b>
      <CalendarGrid month={month} value={value} onChange={onChange} />
    </div>
  )
}
export type NodeItem = Choice & { children?: NodeItem[] }
function Tree({ skin, items, onChange, value }: Items & { items: NodeItem[] } & Part) {
  return (
    <ul {...skin} className={s.tree}>
      {(items as NodeItem[]).map((o) => (
        <li key={o.value}>
          {o.children?.length ? (
            <details>
              <summary>{o.label}</summary>
              <Tree items={o.children} value={value} onChange={onChange} />
            </details>
          ) : (
            <Button
              variant="text"
              disabled={o.disabled}
              aria-pressed={o.value === value}
              onClick={() => onChange?.(o.value)}
            >
              {o.label}
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}
function TreeSelect({ skin, items, ...p }: Omit<Items, 'items'> & { items: NodeItem[] } & Part) {
  const t = useMessages()
  function flat(nodes: NodeItem[], depth = 0): TreeChoice[] {
    return nodes.flatMap(({ children, ...item }) => [
      { ...item, depth },
      ...flat(children ?? [], depth + 1),
    ])
  }
  return (
    <TreeOptions
      skin={skin}
      label={p.label ?? t.choose}
      options={flat(items)}
      value={p.value}
      onChange={p.onChange}
    />
  )
}
type TreeChoice = Choice & { depth?: number }
function TreeOptions({
  skin,
  options: entries,
  value,
  onChange,
  label,
  disabled,
  id,
}: Part & {
  options: TreeChoice[]
  value?: string
  onChange?: (v: string) => void
  label: string
  disabled?: boolean
  id?: string
}) {
  // A value identifies one selection. Keep the first node in traversal order.
  const nodes = new Map<string, TreeChoice>()
  for (const entry of entries) if (!nodes.has(entry.value)) nodes.set(entry.value, entry)
  const options = [...nodes.values()]
  const [key, set] = useControllable(value, options.find((o) => !o.disabled)?.value ?? '', onChange)
  return (
    <InternalList
      skin={skin}
      id={id}
      label={label}
      disabled={disabled}
      searchable={false}
      value={[key]}
      onChange={(v) => set(v[0])}
      options={options.map((o) => ({ ...o, label: typeof o.label === 'string' ? o.label : o.value }))}
      renderOption={(o) => {
        const node = nodes.get(o.value)
        return node?.depth ? (
          <span style={{ paddingInlineStart: node.depth + 'em' }}>{node.label}</span>
        ) : (
          node?.label
        )
      }}
      renderValue={(selected) => nodes.get(selected[0]?.value)?.label}
    />
  )
}
function Cascader({
  skin,
  items,
  onChange,
}: {
  items: NodeItem[]
  onChange?: (path: string[]) => void
} & Part) {
  const t = useMessages()
  const [path, set] = R.useState<string[]>([])
  function level(list: NodeItem[], i: number): Child {
    const next = list.find((x) => x.value === path[i])?.children
    return (
      <>
        <TreeOptions
          key={JSON.stringify(path.slice(0, i))}
          label={t.level.replace('{n}', String(i + 1))}
          options={[{ value: '', label: t.choose }, ...list]}
          value={path[i] ?? ''}
          onChange={(key) => {
            const v = path.slice(0, i)
            if (key) v.push(key)
            set(v)
            onChange?.(v)
          }}
        />
        {next && level(next, i + 1)}
      </>
    )
  }
  return (
    <Flex vertical skin={skin}>
      {level(items, 0)}
    </Flex>
  )
}
function Transfer({
  skin,
  items,
  value,
  onChange,
}: {
  items: Choice[]
  value: string[]
  onChange: (v: string[]) => void
} & Part) {
  const t = useMessages()
  return (
    <div {...skin} className={s.row}>
      {[false, true].map((right) => (
        <Flex vertical key={String(right)}>
          <small>{right ? t.selected : t.options}</small>
          {items
            .filter((x) => value.includes(x.value) === right)
            .map((x) => (
              <Button
                key={x.value}
                disabled={x.disabled}
                onClick={() =>
                  onChange(right ? value.filter((v) => v !== x.value) : [...value, x.value])
                }
              >
                {right ? '← ' : ''}
                {x.label}
                {right ? '' : ' →'}
              </Button>
            ))}
        </Flex>
      ))}
    </div>
  )
}
function Menu({
  skin,
  items,
  value,
  label,
  onChange,
  orientation = 'vertical',
  keyboard = false,
}: Omit<Items, 'items'> & {
  items: (Choice & { href?: string })[]
  orientation?: 'horizontal' | 'vertical'
  keyboard?: boolean
} & Part) {
  const horizontal = orientation === 'horizontal'
  return (
    <nav
      {...skin}
      aria-label={label}
      data-orientation={orientation}
      className={horizontal ? s.group : s.stack}
      onKeyDown={(e) => {
        if (!keyboard || e.altKey || e.ctrlKey || e.metaKey) return
        const rtl = e.currentTarget.matches(':dir(rtl)')
        const next = horizontal ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown',
          prev = horizontal ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp'
        if (![prev, next, 'Home', 'End'].includes(e.key)) return
        const nodes = Array.from(
          e.currentTarget.querySelectorAll<HTMLElement>(':scope > button:enabled,:scope > a[href]'),
        )
        const i = nodes.indexOf(e.target as HTMLElement)
        if (i === -1) return
        e.preventDefault()
        nodes[
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? nodes.length - 1
              : (i + (e.key === prev ? -1 : 1) + nodes.length) % nodes.length
        ]?.focus()
      }}
    >
      {items.map((x) =>
        x.href && !x.disabled ? (
          <a
            key={x.value}
            href={x.href}
            aria-current={x.value === value ? 'page' : undefined}
            onClick={() => onChange?.(x.value)}
          >
            {x.label}
          </a>
        ) : (
          <Button
            key={x.value}
            variant="text"
            aria-current={x.value === value ? 'page' : undefined}
            disabled={x.disabled}
            onClick={() => onChange?.(x.value)}
          >
            {x.label}
          </Button>
        ),
      )}
    </nav>
  )
}
function Tabs({
  skin,
  items,
  value,
  onChange,
  label,
}: Omit<Items, 'items'> & { items: (Choice & { content: Child })[] } & Part) {
  const t = useMessages()
  const [chosen, set] = useControllable(value, items.find((x) => !x.disabled)?.value ?? '', onChange)
  const current =
    items.find((x) => x.value === chosen && !x.disabled)?.value ?? items.find((x) => !x.disabled)?.value
  const id = R.useId()
  return (
    <div {...skin}>
      <div role="tablist" aria-label={label ?? t.tabs} className={s.group}>
        {items.map((x, i) => (
          <Button
            key={x.value}
            role="tab"
            id={id + '-t' + i}
            aria-controls={id + '-p' + i}
            tabIndex={x.value === current ? 0 : -1}
            aria-selected={x.value === current}
            disabled={x.disabled}
            preset={current === x.value ? 'primary' : undefined}
            variant={current === x.value ? 'solid' : 'text'}
            onClick={() => set(x.value)}
            onKeyDown={(e) => {
              const list = items.filter((a) => !a.disabled),
                j = list.indexOf(x),
                n = list.length
              const delta = e.currentTarget.matches(':dir(rtl)') ? -1 : 1
              const to = (
                { ArrowRight: j + delta, ArrowLeft: j - delta, Home: 0, End: n - 1 } as Record<
                  string,
                  number
                >
              )[e.key]
              if (to === undefined || !n) return
              e.preventDefault()
              const dest = list[(to + n) % n]
              set(dest.value)
              e.currentTarget.ownerDocument.getElementById(id + '-t' + items.indexOf(dest))?.focus()
            }}
          >
            {x.label}
          </Button>
        ))}
      </div>
      {items.map((x, i) => (
        <div
          key={x.value}
          id={id + '-p' + i}
          role="tabpanel"
          hidden={current !== x.value}
          aria-labelledby={id + '-t' + i}
        >
          {x.content}
        </div>
      ))}
    </div>
  )
}
function Pagination({
  skin,
  page,
  total,
  onChange,
}: {
  page: number
  total: number
  onChange: (p: number) => void
} & Part) {
  const t = useMessages()
  const pages = Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0
  const current = Math.min(pages, Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1))
  return (
    <Flex wrap align="center" skin={skin}>
      <Button disabled={current <= 1} onClick={() => onChange(current - 1)}>
        {t.previous}
      </Button>
      {current} / {pages}
      <Button disabled={current >= pages} onClick={() => onChange(current + 1)}>
        {t.next}
      </Button>
    </Flex>
  )
}
function Steps({
  skin,
  items,
  current,
  status = 'process',
}: {
  items: Child[]
  current: number
  status?: 'process' | 'finish' | 'wait' | 'error'
} & Part) {
  const t = useMessages()
  return (
    <ol {...skin} className={s.group}>
      {items.map((x, i) => {
        const state = i < current ? 'finish' : i > current ? 'wait' : status
        return (
          <li
            key={i}
            aria-current={i === current ? 'step' : undefined}
            data-status={state}
            style={{
              listStyle: 'none',
              color: state === 'error' ? 'light-dark(#b92343, #ff91a7)' : undefined,
              fontWeight: i === current ? 600 : undefined,
            }}
          >
            {state === 'finish' ? '✓' : i + 1} {x}
            {state === 'error' && ' · ' + t.stepFailed}
          </li>
        )
      })}
    </ol>
  )
}
function List({ skin, items, timeline = false }: { items: Child[]; timeline?: boolean } & Part) {
  const Root = timeline ? 'ol' : 'ul'
  return (
    <Root {...skin} data-timeline={timeline}>
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </Root>
  )
}
function Descriptions({ skin, items }: { items: Record<string, Child> } & Part) {
  return (
    <dl {...skin}>
      {Object.entries(items).map(([k, v]) => (
        <div className={s.row} key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}
type Pop = FloatingOptions & {
  trigger: Child
  children: Child
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}
function Popover({
  skin,
  trigger,
  children,
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  ...options
}: Pop & Part) {
  const [open, set] = useControllable(controlled, defaultOpen, onOpenChange)
  const anchor = R.useRef<HTMLButtonElement>(null),
    id = R.useId()
  return (
    <>
      <Button
        ref={anchor}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => set(!open)}
      >
        {trigger}
      </Button>
      <FloatingPanel
        {...skin}
        {...options}
        id={id}
        open={open}
        anchor={anchor}
        focusOnOpen
        onDismiss={() => set(false)}
      >
        {children}
      </FloatingPanel>
    </>
  )
}
function Dropdown({
  skin,
  trigger,
  items,
  value,
  label,
  onChange,
  triggerMode = 'click',
  ...options
}: Items & FloatingOptions & { trigger: Child; triggerMode?: 'click' | 'contextMenu' } & Part) {
  const [open, set] = R.useState(false)
  const anchor = R.useRef<HTMLDivElement>(null)
  const menu = (
    <Menu
      keyboard
      items={items}
      value={value}
      label={label}
      onChange={(v) => {
        set(false)
        onChange?.(v)
      }}
    />
  )
  if (triggerMode === 'click')
    return (
      <Popover skin={skin} {...options} trigger={trigger} open={open} onOpenChange={set}>
        {menu}
      </Popover>
    )
  return (
    <>
      <div
        ref={anchor}
        tabIndex={0}
        aria-haspopup="menu"
        aria-expanded={open}
        onContextMenu={(e) => {
          e.preventDefault()
          set(true)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
            e.preventDefault()
            set(true)
          }
        }}
      >
        {trigger}
      </div>
      <FloatingPanel
        {...skin}
        {...options}
        anchor={anchor}
        open={open}
        onDismiss={() => set(false)}
        focusOnOpen
      >
        {menu}
      </FloatingPanel>
    </>
  )
}
function SpeedDial({ skin, trigger, items, onChange }: Items & { trigger: Child } & Part) {
  const [open, set] = R.useState(false),
    ref = R.useRef<HTMLDivElement>(null)
  const t = useMessages()
  useDismiss(ref, open, () => set(false))
  return (
    <div {...skin} ref={ref} className={s.stack} style={{ alignItems: 'flex-start' }}>
      <Button
        preset="primary"
        aria-expanded={open}
        aria-label={open ? t.close : undefined}
        style={{ borderRadius: 99 }}
        onClick={() => set(!open)}
      >
        {open ? <ActionIcon icon="close" /> : trigger}
      </Button>
      {open &&
        items.map((x) => (
          <Button
            key={x.value}
            disabled={x.disabled}
            onClick={() => {
              ref.current?.querySelector('button')?.focus({ preventScroll: true })
              onChange?.(x.value)
              set(false)
            }}
          >
            {x.label}
          </Button>
        ))}
    </div>
  )
}
function Tooltip({ skin, label, children }: R.PropsWithChildren<{ label: Child }> & Part) {
  const [open, set] = R.useState(false),
    id = R.useId(),
    anchor = R.useRef<HTMLSpanElement>(null)
  R.useLayoutEffect(() => {
    const host = anchor.current!
    const child = host.querySelector<HTMLElement>(
      'button:enabled,input:enabled,a[href],select:enabled,textarea:enabled,[tabindex="0"]',
    )
    host.tabIndex = child ? -1 : 0
    if (!child || !open) return
    const saved = child.getAttribute('aria-describedby')
    child.setAttribute('aria-describedby', [saved, id].filter(Boolean).join(' '))
    return () => {
      if (saved === null) child.removeAttribute('aria-describedby')
      else child.setAttribute('aria-describedby', saved)
    }
  }, [children, open, id])
  return (
    <>
      <span
        tabIndex={0}
        ref={anchor}
        aria-describedby={open ? id : undefined}
        onMouseEnter={() => set(true)}
        onMouseLeave={() => set(false)}
        onFocus={() => set(true)}
        onBlur={() => set(false)}
      >
        {children}
      </span>
      <FloatingPanel
        {...skin}
        anchor={anchor}
        open={open}
        restoreFocus={false}
        allowSameLayerClick
        id={id}
        role="tooltip"
        placement="top"
        onDismiss={() => set(false)}
        style={{ pointerEvents: 'none' }}
      >
        {label}
      </FloatingPanel>
    </>
  )
}
function Upload({
  skin,
  drop,
  onFiles,
  progress,
  onCancel,
  onRetry,
  ...p
}: R.ComponentProps<'input'> & {
  drop?: boolean
  onFiles?: (files: File[]) => void
  progress?: number
  onCancel?: () => void
  onRetry?: () => void
} & Part) {
  const t = useMessages()
  const [names, setNames] = R.useState('')
  const field = R.useRef<HTMLInputElement>(null)
  R.useImperativeHandle(p.ref, () => field.current!, [])
  R.useEffect(() => {
    const form = field.current?.form
    const reset = () => setNames('')
    form?.addEventListener('reset', reset)
    return () => form?.removeEventListener('reset', reset)
  }, [])
  return (
    <Flex
      vertical
      data-slot={drop ? 'dropzone' : undefined}
      onDragOver={drop ? (e) => e.preventDefault() : undefined}
      onDrop={
        drop
          ? (e) => {
              e.preventDefault()
              const input = field.current
              if (!input || input.matches(':disabled') || !e.dataTransfer.files.length) return
              const win = input.ownerDocument.defaultView!
              const dt = new win.DataTransfer()
              const accepts = input.accept
                .toLowerCase()
                .split(',')
                .map((v) => v.trim())
                .filter(Boolean)
              for (const file of Array.from(e.dataTransfer.files)) {
                if (
                  accepts.length &&
                  !accepts.includes('*/*') &&
                  !accepts.some((rule) =>
                    rule.startsWith('.')
                      ? file.name.toLowerCase().endsWith(rule)
                      : rule.endsWith('/*')
                        ? file.type.toLowerCase().startsWith(rule.slice(0, -1))
                        : file.type.toLowerCase() === rule,
                  )
                )
                  continue
                dt.items.add(file)
                if (!input.multiple) break
              }
              if (!dt.files.length) return
              input.files = dt.files
              input.dispatchEvent(new win.Event('change', { bubbles: true }))
            }
          : undefined
      }
    >
      {drop && <span>{t.drop}</span>}
      <div className={s.group}>
        <span {...skin} className={s.button + ' ' + s.upload}>
          {t.files}
          <input
            aria-label={t.files}
            {...p}
            type="file"
            ref={field}
            onChange={(e) => {
              const files = Array.from(e.currentTarget.files ?? [])
              setNames(files.map((f) => f.name).join(', '))
              p.onChange?.(e)
              onFiles?.(files)
            }}
          />
        </span>
        <span className={s.hint} role="status">
          {names || t.noFiles}
        </span>
      </div>
      {progress != null && <progress data-slot="progress" value={progress} max={100} />}
      {onCancel && <Button onClick={onCancel}>{t.cancel}</Button>}
      {onRetry && <Button onClick={onRetry}>{t.retry}</Button>}
    </Flex>
  )
}
function Carousel({
  skin,
  items,
  autoPlay = false,
  interval = 5000,
}: { items: Child[]; autoPlay?: boolean; interval?: number } & Part) {
  const [i, set] = R.useState(0)
  const [paused, pause] = R.useState(false)
  const [hover, setHover] = R.useState(false)
  const [reduced, setReduced] = R.useState(false)
  const root = R.useRef<HTMLElement>(null)
  const { motion } = useTheme()
  const t = useMessages()
  const enabled = autoPlay && items.length > 1 && motion !== 'reduced'
  R.useEffect(() => {
    if (!enabled || motion !== 'system') return
    const mq = root.current!.ownerDocument.defaultView!.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [enabled, motion])
  const automatic = enabled && !(motion === 'system' && reduced)
  const running = automatic && !paused && !hover
  R.useEffect(() => {
    if (!running) return
    const doc = root.current!.ownerDocument
    const win = doc.defaultView!
    const delay = Number.isFinite(interval) && interval > 0 ? interval : 5000
    const timer = win.setInterval(() => {
      if (!doc.hidden) set((n) => (Math.min(n, items.length - 1) + 1) % items.length)
    }, delay)
    return () => win.clearInterval(timer)
  }, [running, interval, items.length])
  if (!items.length) return <Empty skin={skin} />
  const current = Math.min(i, items.length - 1)
  return (
    <section
      {...skin}
      ref={root}
      aria-roledescription={t.carousel}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={(e) => {
        if (automatic && !e.target.hasAttribute('data-carousel-toggle')) pause(true)
      }}
    >
      {automatic && (
        <Button data-carousel-toggle="" onClick={() => pause(!paused)}>
          {paused ? t.resumeCarousel : t.pauseCarousel}
        </Button>
      )}
      <div aria-live={running ? 'off' : 'polite'}>{items[current]}</div>
      <Pagination page={current + 1} total={items.length} onChange={(p) => set(p - 1)} />
    </section>
  )
}
type Sort<T> = { key: keyof T; direction: 'asc' | 'desc' }
type Filters = Record<string, string>
type Column<T> = {
  key: keyof T
  title: Child
  render?: (row: T) => Child
  sort?: (a: T, b: T) => number
  filters?: readonly { value: string; label: string }[]
  onFilter?: (value: string, row: T) => boolean
  fixed?: 'start' | 'end'
  width?: number
}
export function Table<T>(
  props: Appearance<'Table'> &
    Omit<R.ComponentProps<'div'>, 'onSelect' | 'onChange' | 'color'> & {
      rows: readonly T[]
      columns: readonly Column<T>[]
      rowKey: (row: T) => string
      loading?: boolean
      selected?: readonly string[]
      onSelect?: (keys: string[]) => void
      sort?: Sort<T> | null
      filters?: Filters
      pagination?: { pageSize: number; page?: number }
      onChange?: (state: { sort: Sort<T> | null; filters: Filters; page: number }) => void
      stickyHeader?: boolean
      expandedRowRender?: (row: T) => Child
    },
) {
  const {
    attrs,
    rest: {
      rows,
      columns,
      rowKey,
      loading,
      selected,
      onSelect,
      sort: controlled,
      filters: controlledFilters,
      pagination,
      onChange,
      stickyHeader,
      expandedRowRender,
      ...dom
    },
  } = useAppearance('Table', props)
  const [localSort, setSort] = R.useState<Sort<T> | null>(null)
  const [localFilters, setFilters] = R.useState<Filters>({})
  const [current, setPage] = R.useState(1)
  const [expanded, expand] = R.useState<string[]>([])
  const sort = controlled === undefined ? localSort : controlled
  const filterKeys = new Set(columns.filter((c) => c.filters).map((c) => String(c.key)))
  const activeFilters = (values: Filters) =>
    Object.fromEntries(Object.entries(values).filter(([key]) => filterKeys.has(key)))
  const filters = activeFilters(controlledFilters ?? localFilters)
  R.useLayoutEffect(() => {
    if (Object.keys(localFilters).some((key) => !filterKeys.has(key)))
      setFilters(activeFilters(localFilters))
  }, [columns, localFilters])
  const compare = columns.find((c) => c.key === sort?.key)?.sort
  const visible = rows.filter((row) =>
    columns.every((c) => {
      const key = String(c.key),
        v = Object.hasOwn(filters, key) ? filters[key] : ''
      return !v || !c.filters || (c.onFilter ? c.onFilter(v, row) : String(row[c.key]) === v)
    }),
  )
  if (compare && sort) visible.sort((a, b) => (sort.direction === 'asc' ? 1 : -1) * compare(a, b))
  const size =
    pagination && Number.isFinite(pagination.pageSize)
      ? Math.max(1, Math.floor(pagination.pageSize))
      : visible.length || 1
  const pages = Math.max(1, Math.ceil(visible.length / size))
  const page = Math.min(pages, Math.max(1, Math.trunc(pagination?.page ?? current) || 1))
  R.useLayoutEffect(() => {
    if (pagination?.page === undefined && current !== page) setPage(page)
  }, [current, page, pagination?.page])
  const data = visible.slice((page - 1) * size, page * size)
  const t = useMessages()
  function change(nextSort: Sort<T> | null, nextFilters: Filters, nextPage = 1) {
    if (controlled === undefined) setSort(nextSort)
    if (!controlledFilters) setFilters(nextFilters)
    if (pagination?.page === undefined) setPage(nextPage)
    onChange?.({ sort: nextSort, filters: nextFilters, page: nextPage })
  }
  const header = R.useRef<HTMLTableRowElement>(null)
  const pinActions = columns.some((c) => c.fixed === 'start')
  // Use the real column tracks, including action cells, borders and extra
  // width distributed by automatic table layout. Logical offsets work in RTL.
  const layout = JSON.stringify([
    !!expandedRowRender,
    !!onSelect,
    columns.map((c) => [String(c.key), c.fixed]),
  ])
  R.useLayoutEffect(() => {
    const row = header.current!
    const cells = Array.from(row.cells)
    const table = row.closest('table')!
    const update = () => {
      const widths = cells.map((el) => el.getBoundingClientRect().width)
      for (const side of ['start', 'end']) {
        let offset = 0
        for (let i = 0; i < cells.length; i++) {
          const j = side === 'start' ? i : cells.length - 1 - i
          if (cells[j].dataset.fixed !== side) continue
          table.style.setProperty('--pd-col-' + j, offset + 'px')
          offset += widths[j]
        }
      }
    }
    if (!cells.some((el) => el.dataset.fixed)) return
    update()
    const observer = new row.ownerDocument.defaultView!.ResizeObserver(update)
    for (const cell of cells) if (cell.dataset.fixed) observer.observe(cell, { box: 'border-box' })
    return () => observer.disconnect()
  }, [layout])
  function pinned(index: number, fixed?: 'start' | 'end', width?: number) {
    const w = width ?? (fixed ? 144 : undefined)
    return {
      'data-fixed': fixed,
      style: {
        minWidth: w,
        width: w,
        maxWidth: fixed ? w : undefined,
        overflowWrap: 'anywhere',
        insetInlineStart: fixed === 'start' ? 'var(--pd-col-' + index + ',0px)' : undefined,
        insetInlineEnd: fixed === 'end' ? 'var(--pd-col-' + index + ',0px)' : undefined,
      } as R.CSSProperties,
    }
  }
  const action = (i: number) => (pinActions ? pinned(i, 'start', 56) : {})
  const column = (c: Column<T>, i: number) =>
    pinned(i + Number(!!expandedRowRender) + Number(!!onSelect), c.fixed, c.width)
  return (
    <div {...attrs} {...dom} style={{ overflow: 'auto', ...attrs.style, ...dom.style }}>
      <table className={s.table} aria-busy={loading}>
        <thead data-sticky={stickyHeader || undefined}>
          <tr ref={header}>
            {expandedRowRender && <th {...action(0)} aria-label={t.expand} />}
            {onSelect && <th {...action(Number(!!expandedRowRender))}>{t.select}</th>}
            {columns.map((c, i) => (
              <th
                key={String(c.key)}
                {...column(c, i)}
                aria-sort={
                  sort?.key !== c.key ? undefined : sort.direction === 'asc' ? 'ascending' : 'descending'
                }
              >
                {c.sort ? (
                  <button
                    type="button"
                    onClick={() =>
                      change(
                        sort?.key === c.key && sort.direction === 'desc'
                          ? null
                          : {
                              key: c.key,
                              direction:
                                sort?.key === c.key && sort.direction === 'asc' ? 'desc' : 'asc',
                            },
                        filters,
                      )
                    }
                  >
                    {c.title}{' '}
                    <span data-slot="sort-direction" aria-hidden="true">
                      {sort?.key !== c.key ? '↕' : sort.direction === 'asc' ? '↑' : '↓'}
                    </span>
                  </button>
                ) : (
                  c.title
                )}
                {c.filters && (
                  <select
                    className={s.input}
                    aria-label={t.filter + ' ' + (typeof c.title === 'string' ? c.title : String(c.key))}
                    value={Object.hasOwn(filters, String(c.key)) ? filters[String(c.key)] : ''}
                    onChange={(e) => change(sort, { ...filters, [String(c.key)]: e.target.value })}
                  >
                    <option value="">{t.all}</option>
                    {c.filters.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => {
            const k = rowKey(row),
              open = expanded.includes(k)
            return (
              <R.Fragment key={k}>
                <tr aria-selected={selected ? selected.includes(k) : undefined}>
                  {expandedRowRender && (
                    <td {...action(0)}>
                      <Button
                        variant="text"
                        aria-label={t.expand + ' ' + k}
                        aria-expanded={open}
                        onClick={() => expand(open ? expanded.filter((x) => x !== k) : [...expanded, k])}
                      >
                        {open ? '−' : '+'}
                      </Button>
                    </td>
                  )}
                  {onSelect && (
                    <td {...action(Number(!!expandedRowRender))}>
                      <Checkbox
                        checked={selected?.includes(k) ?? false}
                        aria-label={k}
                        onChange={(e) =>
                          onSelect(
                            e.target.checked
                              ? [...(selected ?? []), k]
                              : (selected ?? []).filter((x) => x !== k),
                          )
                        }
                      />
                    </td>
                  )}
                  {columns.map((c, i) => (
                    <td key={String(c.key)} {...column(c, i)}>
                      {c.render ? c.render(row) : String(row[c.key] ?? '')}
                    </td>
                  ))}
                </tr>
                {open && expandedRowRender && (
                  <tr data-slot="expanded">
                    <td colSpan={columns.length + 1 + Number(!!onSelect)}>{expandedRowRender(row)}</td>
                  </tr>
                )}
              </R.Fragment>
            )
          })}
        </tbody>
      </table>
      {loading ? <div role="status">{t.loading}</div> : !visible.length && <Empty />}
      {pagination && pages > 1 && (
        <Pagination page={page} total={pages} onChange={(n) => change(sort, filters, n)} />
      )}
    </div>
  )
}

const StyledMentions = styled('Mentions', Mentions)
const StyledCalendar = styled('Calendar', Calendar)
const StyledTree = styled('Tree', Tree)
const StyledTreeSelect = styled('TreeSelect', TreeSelect)
const StyledCascader = styled('Cascader', Cascader)
const StyledTransfer = styled('Transfer', Transfer)
const StyledMenu = styled('Menu', Menu)
const StyledTabs = styled('Tabs', Tabs)
const StyledPagination = styled('Pagination', Pagination)
const StyledSteps = styled('Steps', Steps)
const StyledList = styled('List', List)
const StyledDescriptions = styled('Descriptions', Descriptions)
const StyledPopover = styled('Popover', Popover)
const StyledDropdown = styled('Dropdown', Dropdown)
const StyledSpeedDial = styled('SpeedDial', SpeedDial)
const StyledTooltip = styled('Tooltip', Tooltip)
const StyledUpload = styled('Upload', Upload)
const StyledCarousel = styled('Carousel', Carousel)
export { Pagination as InternalPagination, Upload as InternalUpload }
export {
  StyledMentions as Mentions,
  StyledCalendar as Calendar,
  StyledTree as Tree,
  StyledTreeSelect as TreeSelect,
  StyledCascader as Cascader,
  StyledTransfer as Transfer,
  StyledMenu as Menu,
  StyledTabs as Tabs,
  StyledPagination as Pagination,
  StyledSteps as Steps,
  StyledList as List,
  StyledDescriptions as Descriptions,
  StyledPopover as Popover,
  StyledDropdown as Dropdown,
  StyledSpeedDial as SpeedDial,
  StyledTooltip as Tooltip,
  StyledUpload as Upload,
  StyledCarousel as Carousel,
}
