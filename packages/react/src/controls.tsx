import { styled, type Part } from './appearance'
import { InternalCheckbox as Checkbox } from './checkbox'

import { CalendarGrid } from './pickers'
import { Suggestions } from './suggestions'
import { ActionIcon } from './inline-action'
import { useAppearance, type Appearance } from './appearance'
import { SelectionList, InternalList } from './selection-list'
import { FloatingPanel, type FloatingOptions } from './floating'
import { useMessages } from './locale'
import * as R from 'react'
import { useControllable, useDismiss, type Choice } from '@crackrammer/prism-design-headless'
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
  onChange,
}: { users: string[]; onChange?: (text: string) => void } & Part) {
  const [text, set] = R.useState('')
  const match = text.match(/@([^\s@]*)$/)
  function update(v: string) {
    set(v)
    onChange?.(v)
  }
  return (
    <Flex vertical>
      <Input
        {...skin}
        value={text}
        placeholder={useMessages().mention}
        onChange={(e) => update(e.target.value)}
      />
      {match &&
        users
          .filter((x) => x.startsWith(match[1]))
          .map((x) => (
            <Button key={x} onClick={() => update(text.slice(0, -match[0].length) + '@' + x + ' ')}>
              {x}
            </Button>
          ))}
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
          {o.children ? (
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
  function flat(nodes: NodeItem[], depth = 0): Choice[] {
    return nodes.flatMap((item) => [
      {
        ...item,
        label: (
          <>
            {'  '.repeat(depth)}
            {item.label}
          </>
        ),
      },
      ...flat(item.children ?? [], depth + 1),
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
function TreeOptions({
  skin,
  options,
  value,
  onChange,
  label,
  disabled,
  id,
}: Part & {
  options: Choice[]
  value?: string
  onChange?: (v: string) => void
  label: string
  disabled?: boolean
  id?: string
}) {
  const [key, set] = useControllable(value, options.find((o) => !o.disabled)?.value ?? '', onChange)
  const labels = new Map(options.map((o) => [o.value, o.label]))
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
      renderOption={(o) => labels.get(o.value)}
      renderValue={(selected) => labels.get(selected[0]?.value)}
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
        const next = horizontal ? 'ArrowRight' : 'ArrowDown',
          prev = horizontal ? 'ArrowLeft' : 'ArrowUp'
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
              const to = (
                { ArrowRight: j + 1, ArrowLeft: j - 1, Home: 0, End: n - 1 } as Record<string, number>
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
  return (
    <Flex wrap align="center" skin={skin}>
      <Button disabled={page <= 1} onClick={() => onChange(page - 1)}>
        {t.previous}
      </Button>
      {page} / {total}
      <Button disabled={page >= total} onClick={() => onChange(page + 1)}>
        {t.next}
      </Button>
    </Flex>
  )
}
function Steps({ skin, items, current }: { items: Child[]; current: number } & Part) {
  return (
    <ol {...skin} className={s.group}>
      {items.map((x, i) => (
        <li
          key={i}
          aria-current={i === current ? 'step' : undefined}
          style={{ listStyle: 'none', opacity: i > current ? 0.6 : 1 }}
        >
          {i < current ? '✓' : i + 1} {x}
        </li>
      ))}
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
              const dt = new DataTransfer()
              for (const file of Array.from(e.dataTransfer.files)) {
                dt.items.add(file)
                if (!input.multiple) break
              }
              input.files = dt.files
              input.dispatchEvent(new Event('change', { bubbles: true }))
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
function Carousel({ skin, items }: { items: Child[] } & Part) {
  const [i, set] = R.useState(0)
  const t = useMessages()
  if (!items.length) return <Empty skin={skin} />
  const current = Math.min(i, items.length - 1)
  return (
    <section {...skin} aria-roledescription={t.carousel}>
      {items[current]}
      <Pagination page={current + 1} total={items.length} onChange={(p) => set(p - 1)} />
    </section>
  )
}
export function Table<T>(
  props: Appearance<'Table'> & {
    rows: T[]
    columns: { key: keyof T; title: Child; render?: (row: T) => Child; sort?: (a: T, b: T) => number }[]
    rowKey: (r: T) => string
    loading?: boolean
    selected?: string[]
    onSelect?: (keys: string[]) => void
  },
) {
  const {
    attrs,
    rest: { rows, columns, rowKey, loading, selected, onSelect },
  } = useAppearance('Table', props)
  const [sort, set] = R.useState({ i: -1, direction: 1 }),
    compare = columns[sort.i]?.sort
  const data = compare ? [...rows].sort((a, b) => sort.direction * compare(a, b)) : rows
  const t = useMessages()
  return (
    <div {...attrs} style={{ overflow: 'auto' }}>
      <table className={s.table} aria-busy={loading}>
        <thead>
          <tr>
            {onSelect && <th>{t.select}</th>}
            {columns.map((c, i) => (
              <th
                key={String(c.key)}
                aria-sort={sort.i !== i ? undefined : sort.direction === 1 ? 'ascending' : 'descending'}
              >
                {c.sort ? (
                  <button
                    type="button"
                    onClick={() => set({ i, direction: sort.i === i ? -sort.direction : 1 })}
                  >
                    {c.title} ↕
                  </button>
                ) : (
                  c.title
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((r) => {
            const k = rowKey(r)
            return (
              <tr key={k}>
                {onSelect && (
                  <td>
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
                {columns.map((c) => (
                  <td key={String(c.key)}>{c.render ? c.render(r) : String(r[c.key] ?? '')}</td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
      {loading ? <div role="status">{t.loading}</div> : !rows.length && <Empty />}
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
