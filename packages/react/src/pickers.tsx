import { styled, type Part } from './appearance'
import * as R from 'react'
import { InternalButton as Button } from './button'
import { InternalInput as Input, inputValue } from './input'
import { InlineAction } from './inline-action'
import { FloatingPanel } from './floating'
import { useMessages } from './locale'
import s from './ui.module.css'

type Kind = 'date' | 'time' | 'datetime-local' | 'color'
type BasePicker = Omit<R.ComponentProps<'input'>, 'type' | 'size'> & {
  native?: boolean
  htmlSize?: number
}
export type PickerProps<C extends 'DatePicker' | 'TimePicker' | 'ColorPicker' = 'DatePicker'> =
  BasePicker &
    import('./appearance').Appearance<C> &
    (C extends 'DatePicker'
      ? DateOptions & { showTime?: boolean }
      : C extends 'ColorPicker'
        ? ColorOptions
        : {})
const pad = (n: number) => String(n).padStart(2, '0')
const formats = {
  date: 'YYYY-MM-DD',
  time: 'HH:mm',
  'datetime-local': 'YYYY-MM-DDTHH:mm',
  color: '#RRGGBB',
}
const colors = [
  '#e34455',
  '#e67625',
  '#ca941b',
  '#129963',
  '#0b929f',
  '#1474df',
  '#5142ce',
  '#9554ca',
  '#e64091',
  '#101725',
  '#777777',
  '#ffffff',
]
type DateOptions = {
  picker?: 'date' | 'week' | 'month' | 'year'
  /** Custom text values and form submission use this format. Bounds stay ISO. */
  format?: 'YYYY-MM-DD' | 'YYYY/MM/DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY'
  disabledDate?: (day: string) => boolean
}
type ColorOptions = { alpha?: boolean; gradient?: boolean; presets?: readonly string[] }
const probes = new WeakMap<HTMLInputElement, HTMLInputElement>()
function isoWeek(day: string) {
  const date = new Date(day + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7))
  const year = String(date.getUTCFullYear()).padStart(4, '0')
  return (
    year +
    '-W' +
    pad(1 + Math.floor((date.getTime() - Date.parse(year + '-01-01T00:00:00Z')) / 604800000))
  )
}
function monday(week: string) {
  const date = new Date(week.slice(0, 4) + '-01-04T00:00:00Z')
  date.setUTCDate(5 - (date.getUTCDay() || 7) + 7 * (Number(week.slice(6)) - 1))
  return date.toISOString().slice(0, 10)
}
function iso(text: string, format: DateOptions['format']) {
  if (!format || format === 'YYYY-MM-DD' || !text) return text
  const parts = text.split('/')
  if (parts.length !== 3) return ''
  const order = format.split('/')
  return ['YYYY', 'MM', 'DD'].map((k) => parts[order.indexOf(k)]).join('-')
}
function display(text: string, format: DateOptions['format']) {
  if (!text || !format) return text
  return format
    .replace('YYYY', text.slice(0, 4))
    .replace('MM', text.slice(5, 7))
    .replace('DD', text.slice(8, 10))
}
function period(day: string, picker: DateOptions['picker']) {
  if (!day) return ''
  if (picker === 'year') return day.slice(0, 4)
  if (picker === 'month') return day.slice(0, 7)
  if (picker === 'week') return /^\d{4}-\d{2}-\d{2}$/.test(day) ? isoWeek(day) : day
  return day
}
function validPeriod(value: string, picker: DateOptions['picker']) {
  if (picker === 'year') return /^\d{4}$/.test(value) && Number(value) > 0
  if (picker === 'month') return /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && +value.slice(0, 4) > 0
  return /^\d{4}-W\d{2}$/.test(value) && +value.slice(0, 4) > 0 && isoWeek(monday(value)) === value
}
function PeriodGrid({
  month,
  picker,
  shiftTo,
  choose,
  allowed,
}: {
  month: string
  picker: 'year' | 'month'
  shiftTo: (v: string) => void
  choose: (v: string) => void
  allowed: (v: string) => boolean
}) {
  const t = useMessages()
  const year = Number(month.slice(0, 4)),
    years = picker === 'year'
  const first = Math.floor((year - 1) / 12) * 12 + 1
  const label = years ? first + ' – ' + Math.min(9999, first + 11) : year
  const step = years ? 144 : 12
  const base = years ? String(first).padStart(4, '0') + '-01' : month
  return (
    <>
      <div className={s.row}>
        <Button
          aria-label={t.previous}
          disabled={years ? first <= 1 : year <= 1}
          onClick={() => shiftTo(shift(base, -step))}
        >
          ‹
        </Button>
        <strong aria-live="polite">{label}</strong>
        <Button
          aria-label={t.next}
          disabled={years ? first + 12 > 9999 : year >= 9999}
          onClick={() => shiftTo(shift(base, step))}
        >
          ›
        </Button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 4 }}>
        {Array.from({ length: years ? Math.min(12, 10000 - first) : 12 }, (_, i) => {
          const v = years ? String(first + i).padStart(4, '0') : month.slice(0, 5) + pad(i + 1)
          return (
            <Button
              key={v}
              aria-label={v}
              variant="text"
              disabled={!allowed(v)}
              onClick={() => choose(v)}
            >
              {years ? v : pad(i + 1)}
            </Button>
          )
        })}
      </div>
    </>
  )
}
const blend =
  /^linear-gradient\((\d{1,3})deg,\s*(#[\da-f]{6}(?:[\da-f]{2})?),\s*(#[\da-f]{6}(?:[\da-f]{2})?)\)$/i
function validColor(value: string, alpha?: boolean, gradient?: boolean): boolean {
  const pair = gradient && value.match(blend)
  if (pair) return +pair[1] <= 360 && validColor(pair[2], alpha) && validColor(pair[3], alpha)
  return (alpha ? /^#[\da-f]{6}(?:[\da-f]{2})?$/i : /^#[\da-f]{6}$/i).test(value)
}

function localDate() {
  const d = new Date()
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
}
function valid(input: HTMLInputElement, kind: Kind, value: string) {
  if (!value) return !input.required
  if (kind === 'color') return /^#[a-f0-9]{6}$/i.test(value)
  // Use the platform constraint engine off-screen, never its picker UI.
  let probe = probes.get(input)
  if (!probe) {
    probe = input.ownerDocument.createElement('input')
    probes.set(input, probe)
  }
  probe.type = kind
  probe.min = input.min
  probe.max = input.max
  probe.step = input.step
  probe.defaultValue = input.defaultValue
  probe.value = value
  return !!probe.value && probe.validity.valid
}
function shift(month: string, delta: number) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(0)
  d.setUTCFullYear(y, m - 1 + delta, 1)
  return String(d.getUTCFullYear()).padStart(4, '0') + '-' + pad(d.getUTCMonth() + 1)
}
export function CalendarGrid({
  month,
  value,
  onChange,
  disabledDate,
  highlight,
  min,
  max,
}: {
  month: string
  disabledDate?: (day: string) => boolean
  highlight?: (day: string) => boolean
  value?: string
  onChange?: (v: string) => void
  min?: string
  max?: string
}) {
  const t = useMessages()
  const [year, m] = month.split('-').map(Number)
  if (!/^\d{4}-\d{2}$/.test(month) || !year || m < 1 || m > 12) return null
  const first = new Date(0)
  first.setUTCFullYear(year, m - 1, 1)
  const start = first.getUTCDay()
  first.setUTCFullYear(year, m, 0)
  return (
    <div
      className={s.calendar}
      onKeyDown={(e) => {
        const days = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'))
        const index = days.indexOf(e.target as HTMLButtonElement)
        if (index < 0) return
        const target: Record<string, number> = {
          ArrowLeft: index - 1,
          ArrowRight: index + 1,
          ArrowUp: index - 7,
          ArrowDown: index + 7,
          Home: 0,
          End: days.length - 1,
        }
        if (!Object.hasOwn(target, e.key)) return
        e.preventDefault()
        days[target[e.key]]?.focus()
      }}
    >
      {t.weekdays.map((x, i) => (
        <span key={i}>{x}</span>
      ))}
      {Array.from({ length: first.getUTCDate() }, (_, i) => {
        const date = month + '-' + pad(i + 1)
        return (
          <Button
            key={date}
            aria-label={date}
            data-in-range={highlight?.(date) || undefined}
            data-pd-autofocus={date === value ? '' : undefined}
            style={{ gridColumnStart: i === 0 ? start + 1 : undefined }}
            preset={date === value ? 'primary' : undefined}
            variant={date === value ? 'solid' : 'text'}
            disabled={!!((min && date < min) || (max && date > max) || disabledDate?.(date))}
            aria-pressed={date === value}
            onClick={() => onChange?.(date)}
          >
            {i + 1}
          </Button>
        )
      })}
    </div>
  )
}
function TimeColumn({
  label,
  n,
  value,
  onChange,
}: {
  label: string
  n: number
  value: string
  onChange: (v: string) => void
}) {
  const active = R.useRef<HTMLButtonElement>(null)
  R.useLayoutEffect(() => {
    // Scroll only this column. scrollIntoView can move the page and flip the popup.
    const button = active.current
    const list = button?.parentElement
    if (!button || !list) return
    const reveal = () => {
      const item = button.getBoundingClientRect(),
        box = list.getBoundingClientRect()
      if (item.top < box.top || item.bottom > box.bottom)
        list.scrollTop += (item.top + item.bottom - box.top - box.bottom) / 2
    }
    reveal()
    const observer = new ResizeObserver(reveal)
    observer.observe(list)
    return () => observer.disconnect()
  }, [value])
  return (
    <div
      className={s.timeColumn}
      role="group"
      aria-label={label}
      onKeyDown={(e) => {
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
        e.preventDefault()
        const index =
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? n - 1
              : (Number(value) + (e.key === 'ArrowUp' ? -1 : 1) + n) % n
        onChange(pad(index))
        e.currentTarget.querySelectorAll('button')[index]?.focus({ preventScroll: true })
      }}
    >
      {Array.from({ length: n }, (_, i) => {
        const v = pad(i),
          selected = v === value
        return (
          <Button
            key={v}
            preset={selected ? 'primary' : undefined}
            variant={selected ? 'solid' : 'text'}
            ref={selected ? active : undefined}
            tabIndex={selected ? 0 : -1}
            data-pd-autofocus={selected ? '' : undefined}
            aria-pressed={selected}
            onClick={() => onChange(v)}
          >
            {v}
          </Button>
        )
      })}
    </div>
  )
}
function ColorPanel({
  value: raw,
  change: update,
  alpha,
  gradient,
  presets,
}: ColorOptions & { value: string; change: (v: string) => void }) {
  const [stop, select] = R.useState(0)
  const pair = raw.match(blend)
  const value = pair ? pair[stop + 2] : raw
  const combine = (a: string, b: string, deg: string) =>
    update('linear-gradient(' + deg + 'deg, ' + a + ', ' + b + ')')
  const change = (v: string) =>
    pair ? combine(stop ? pair[2] : v, stop ? v : pair[3], pair[1]) : update(v)

  const t = useMessages()
  return (
    <>
      {gradient && (
        <Button
          aria-pressed={!!pair}
          onClick={() => {
            select(0)
            if (pair) update(value)
            else combine(value, '#ffffff', '90')
          }}
        >
          {t.gradient}
        </Button>
      )}
      {pair && (
        <>
          <div className={s.row}>
            {[0, 1].map((i) => (
              <Button key={i} aria-pressed={stop === i} onClick={() => select(i)}>
                <span className={s.swatch} style={{ background: pair[i + 2] }} />
                {i ? t.end : t.start}
              </Button>
            ))}
          </div>
          <label>
            {t.angle}{' '}
            <input
              type="range"
              data-slot="slider"
              min={0}
              max={360}
              value={+pair[1]}
              onChange={(e) => combine(pair[2], pair[3], e.target.value)}
            />
            {pair[1]}°
          </label>
        </>
      )}
      <div className={s.palette}>
        {[...new Set(presets ?? colors)]
          .filter((v) => validColor(v, alpha, gradient))
          .map((color) => (
            <button
              type="button"
              className={s.swatch}
              key={color}
              aria-label={color}
              aria-pressed={color.toLowerCase() === (blend.test(color) ? raw : value).toLowerCase()}
              style={{ background: color }}
              onClick={() => {
                if (blend.test(color)) {
                  select(0)
                  update(color)
                } else change(color)
              }}
            />
          ))}
      </div>
      {(alpha ? ['R', 'G', 'B', 'A'] : ['R', 'G', 'B']).map((key, i) => {
        const start = 1 + i * 2
        const n = parseInt(value.slice(start, start + 2) || 'ff', 16)
        return (
          <label className={s.row} key={key}>
            {key}
            <input
              data-slot="slider"
              type="range"
              min="0"
              max="255"
              aria-label={key}
              value={n}
              onChange={(e) =>
                change(
                  value.slice(0, start) +
                    Number(e.target.value).toString(16).padStart(2, '0') +
                    value.slice(start + 2),
                )
              }
            />
            <span>{n}</span>
          </label>
        )
      })}
      <span className={s.row}>
        <span className={s.swatch} style={{ flex: 1, background: raw }} />
        <output aria-label={t.color}>{value}</output>
      </span>
    </>
  )
}
type PanelOptions = DateOptions & ColorOptions & { interval?: readonly [string, string] }
function PanelInput({
  skin,
  htmlSize,
  kind,
  ref,
  picker = 'date',
  format,
  disabledDate,
  alpha,
  gradient,
  presets,
  interval,
  ...props
}: BasePicker & Part & PanelOptions & { kind: Kind }) {
  const t = useMessages()
  const [open, show] = R.useState(false)
  const inside = R.useRef<HTMLDivElement>(null)
  const host = R.useRef<HTMLDivElement>(null),
    field = R.useRef<HTMLInputElement>(null)
  R.useImperativeHandle(ref, () => field.current!, [])
  const id = R.useId()
  const [month, setMonth] = R.useState(''),
    [date, setDate] = R.useState(''),
    [time, setTime] = R.useState('00:00'),
    [color, setColor] = R.useState('#000000')
  const datePart = kind === 'date' || kind === 'datetime-local',
    timePart = kind === 'time' || kind === 'datetime-local'
  const label =
    kind === 'date' && picker !== 'date'
      ? t[picker]
      : kind === 'color'
        ? t.color
        : kind === 'time'
          ? t.time
          : kind === 'date'
            ? t.date
            : t.dateTime
  const [typedColor, setTypedColor] = R.useState(String(props.defaultValue ?? ''))
  const swatch = String(props.value ?? typedColor)
  const [clockMode, setClockMode] = R.useState(false)
  const disabled = props.disabled || props.readOnly
  const min = String(props.min ?? ''),
    max = String(props.max ?? '')
  const seconds = !!(
    Number(props.step) % 60 ||
    time.length > 5 ||
    min.split(':').length > 2 ||
    max.split(':').length > 2
  )
  const unit = kind === 'date' && picker !== 'date'
  const formatDay = kind === 'date' && !unit ? format : undefined
  const allowed = R.useCallback(
    (v: string) => {
      if (!v) return !props.required
      if (kind === 'color') return validColor(v, alpha, gradient)
      if (unit)
        return (
          validPeriod(v, picker) &&
          (!min || v >= period(min, picker)) &&
          (!max || v <= period(max, picker)) &&
          !disabledDate?.(v)
        )
      return !!field.current && valid(field.current, kind, v) && !disabledDate?.(v.slice(0, 10))
    },
    [
      props.required,
      kind,
      alpha,
      gradient,
      unit,
      picker,
      min,
      max,
      disabledDate,
      props.step,
      props.defaultValue,
    ],
  )
  const draft =
    kind === 'color'
      ? color
      : kind === 'time'
        ? time
        : kind === 'date'
          ? period(date, picker)
          : date + 'T' + time
  const check = R.useCallback(() => {
    const input = field.current!
    input.setCustomValidity(
      input.value && (!iso(input.value, formatDay) || !allowed(iso(input.value, formatDay)))
        ? t.invalidValue
        : '',
    )
  }, [allowed, formatDay, t])
  R.useLayoutEffect(() => {
    check()
    if (disabled) show(false)
  }, [check, props.value, disabled])
  R.useEffect(() => {
    const form = field.current?.form
    const reset = () => {
      show(false)
      queueMicrotask(() => {
        if (field.current) {
          check()
          if (kind === 'color') setTypedColor(field.current.value)
        }
      })
    }
    form?.addEventListener('reset', reset)
    return () => form?.removeEventListener('reset', reset)
  }, [check, kind])
  function begin() {
    if (disabled || open) return
    const raw = iso(field.current!.value, formatDay)
    const current = raw && allowed(raw) ? raw : unit ? period(min, picker) : min
    const day =
      datePart && current
        ? picker === 'week' && validPeriod(current, 'week')
          ? monday(current)
          : picker === 'month'
            ? current + '-01'
            : picker === 'year'
              ? current + '-01-01'
              : current.slice(0, 10)
        : localDate()
    const clamped =
      max && period(day, picker) > period(max, picker)
        ? picker === 'week' && validPeriod(period(max, picker), 'week')
          ? monday(period(max, picker))
          : picker === 'year'
            ? max.slice(0, 4) + '-01-01'
            : picker === 'month'
              ? max.slice(0, 7) + '-01'
              : max.slice(0, 10)
        : day
    setMonth(clamped.slice(0, 7))
    setDate(clamped)
    setTime(timePart && current ? current.split('T').pop()!.slice(0, 8) : '00:00')
    setColor(kind === 'color' && validColor(raw, alpha, gradient) ? raw.toLowerCase() : '#000000')
    setClockMode(false)
    show(true)
  }
  function commit(value: string) {
    inputValue(field.current!, display(value, formatDay))
    show(false)
    field.current?.focus({ preventScroll: true })
  }
  const parts = time.split(':')
  function clock(i: number, v: string) {
    const next = [parts[0], parts[1], ...(seconds ? [parts[2] ?? '00'] : [])]
    next[i] = v
    setTime(next.join(':'))
  }
  const acceptable = R.useMemo(() => !open || !field.current || allowed(draft), [open, allowed, draft])
  return (
    <div ref={host} className={s.picker} data-slot="picker" data-kind={kind}>
      <Input
        placeholder={
          formatDay ??
          (unit
            ? { week: 'YYYY-Www', month: 'YYYY-MM', year: 'YYYY', date: 'YYYY-MM-DD' }[picker]
            : formats[kind])
        }
        autoComplete="off"
        aria-label={props['aria-labelledby'] || props.id ? undefined : label}
        {...props}
        {...skin}
        size={htmlSize}
        ref={field}
        type="text"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onInput={(e) => {
          check()
          if (kind === 'color') setTypedColor(e.currentTarget.value)
          props.onInput?.(e)
        }}
        onClick={(e) => {
          props.onClick?.(e)
          if (!e.defaultPrevented) begin()
        }}
        onKeyDown={(e) => {
          props.onKeyDown?.(e)
          if (!e.defaultPrevented && !e.nativeEvent.isComposing && e.key === 'ArrowDown') {
            e.preventDefault()
            begin()
          }
        }}
      />
      <InlineAction
        icon={kind === 'time' ? 'time' : 'date'}
        label={label}
        aria-expanded={open}
        disabled={disabled}
        style={
          kind === 'color'
            ? {
                background: validColor(swatch, alpha, gradient)
                  ? swatch
                  : 'conic-gradient(#ef5873,#e5b432,#45bb85,#36a7df,#7851e7,#ef5873)',
                color: 'transparent',
                border: '1px solid var(--pd-border)',
                height: 22,
                width: 22,
                insetInlineEnd: 9,
              }
            : undefined
        }
        onClick={() => (open ? show(false) : begin())}
      />
      <FloatingPanel
        {...skin}
        open={open && !disabled}
        id={id}
        anchor={host}
        role="dialog"
        aria-label={label}
        focusOnOpen
        restoreFocus={false}
        onDismiss={() => {
          show(false)
          field.current?.focus({ preventScroll: true })
        }}
      >
        <div ref={inside} className={s.pickerBox}>
          {kind === 'datetime-local' && (
            <div className={s.row}>
              <Button size="small" aria-pressed={!clockMode} onClick={() => setClockMode(false)}>
                {date}
              </Button>
              <Button size="small" aria-pressed={clockMode} onClick={() => setClockMode(true)}>
                {time}
              </Button>
            </div>
          )}
          <div className={s.pickerViews} hidden={kind === 'color'}>
            {kind === 'date' && (picker === 'year' || picker === 'month') ? (
              <div className={s.dateView}>
                <PeriodGrid
                  picker={picker}
                  month={month}
                  shiftTo={setMonth}
                  choose={commit}
                  allowed={allowed}
                />
              </div>
            ) : (
              datePart && (
                <div
                  className={s.dateView}
                  inert={clockMode}
                  style={{ visibility: clockMode ? 'hidden' : undefined }}
                >
                  <div className={s.row}>
                    <Button
                      aria-label={t.previousMonth}
                      disabled={month === '0001-01' || (!unit && !!min && month <= min.slice(0, 7))}
                      onClick={() => setMonth(shift(month, -1))}
                    >
                      ‹
                    </Button>
                    <strong aria-live="polite">{month}</strong>
                    <Button
                      aria-label={t.nextMonth}
                      disabled={month === '9999-12' || (!unit && !!max && month >= max.slice(0, 7))}
                      onClick={() => setMonth(shift(month, 1))}
                    >
                      ›
                    </Button>
                  </div>
                  <CalendarGrid
                    month={month}
                    min={unit ? undefined : min.slice(0, 10)}
                    max={unit ? undefined : max.slice(0, 10)}
                    disabledDate={unit ? (v) => !allowed(period(v, picker)) : disabledDate}
                    highlight={
                      interval
                        ? (v) => !!interval[0] && !!interval[1] && v >= interval[0] && v <= interval[1]
                        : picker === 'week'
                          ? (v) => isoWeek(v) === draft
                          : undefined
                    }
                    value={date}
                    onChange={(v) => {
                      if (kind === 'date' && allowed(period(v, picker))) commit(period(v, picker))
                      else {
                        setDate(v)
                        if (kind === 'datetime-local') {
                          setClockMode(true)
                          field.current?.ownerDocument.defaultView?.requestAnimationFrame(() =>
                            inside.current
                              ?.querySelector<HTMLElement>(
                                '[data-slot=time-columns] [aria-pressed=true]',
                              )
                              ?.focus({ preventScroll: true }),
                          )
                        }
                      }
                    }}
                  />
                </div>
              )
            )}
            {timePart && (!datePart || clockMode) && (
              <div className={s.timeGrid} data-slot="time-columns">
                {[t.hour, t.minute, ...(seconds ? [t.second] : [])].map((key, i) => (
                  <TimeColumn
                    label={key}
                    key={key}
                    n={i === 0 ? 24 : 60}
                    value={parts[i] ?? '00'}
                    onChange={(v) => clock(i, v)}
                  />
                ))}
              </div>
            )}
          </div>
          {kind === 'color' && (
            <ColorPanel
              value={color}
              change={setColor}
              alpha={alpha}
              gradient={gradient}
              presets={presets}
            />
          )}
          {!acceptable && (
            <div role="alert" className={s.hint}>
              {t.invalidValue}
            </div>
          )}
          <div className={s.row}>
            <Button size="small" variant="text" onClick={() => commit('')}>
              {t.clear}
            </Button>
            {timePart && <output>{time}</output>}
            <Button size="small" preset="primary" disabled={!acceptable} onClick={() => commit(draft)}>
              {t.confirm}
            </Button>
          </div>
        </div>
      </FloatingPanel>
    </div>
  )
}
function picker(kind: Kind) {
  return function Picker({
    native,
    skin,
    htmlSize,
    picker,
    format,
    disabledDate,
    alpha,
    gradient,
    presets,
    interval,
    ...p
  }: BasePicker & Part & PanelOptions) {
    const custom =
      (picker && picker !== 'date') || format || disabledDate || alpha || gradient || presets
    return native && !custom ? (
      <Input {...p} size={htmlSize} {...skin} type={kind} />
    ) : (
      <PanelInput
        {...p}
        {...{ picker, format, disabledDate, alpha, gradient, presets, interval }}
        htmlSize={htmlSize}
        skin={skin}
        kind={kind}
      />
    )
  }
}
const DateField = picker('date'),
  TimeField = picker('time'),
  DateTimeField = picker('datetime-local')
function range(type: 'date' | 'time') {
  const Picker = type === 'date' ? DateField : TimeField
  return function Range({
    skin,
    name,
    label,
    native,
    disabled,
    required,
    value,
    defaultValue,
    onChange,
    step,
    disabledDate,
    min,
    max,
  }: Part & {
    name?: string
    value?: readonly [string, string]
    defaultValue?: readonly [string, string]
    onChange?: (next: [string, string]) => void
    step?: number
    disabledDate?: (day: string) => boolean
    label?: string
    native?: boolean
    disabled?: boolean
    required?: boolean
    min?: string
    max?: string
  }) {
    const t = useMessages()
    const [pair, update] = R.useState<readonly [string, string]>(defaultValue ?? ['', ''])
    const [start, end] = value ?? pair
    const usable = (s: string) =>
      type === 'date'
        ? /^\d{4}-\d{2}-\d{2}$/.test(s) &&
          Number.isFinite(Date.parse(s)) &&
          new Date(s).toISOString().slice(0, 10) === s
        : /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(s)
    const change = (next: [string, string]) => {
      if (!value) update(next)
      onChange?.(next)
    }
    const root = R.useRef<HTMLDivElement>(null)
    const initial = R.useRef(defaultValue)
    R.useLayoutEffect(() => {
      initial.current = defaultValue
    }, [defaultValue])
    R.useEffect(() => {
      const form = root.current?.closest('form')
      const clear = () => update(initial.current ?? ['', ''])
      form?.addEventListener('reset', clear)
      return () => form?.removeEventListener('reset', clear)
    }, [])
    const props = { native, disabled, required, max, skin, step, disabledDate, interval: value ?? pair }
    return (
      <div {...skin} ref={root} className={s.range} role="group" aria-label={label ?? t.range}>
        <Picker
          {...props}
          min={min}
          placeholder={t.start + (type === 'time' ? ' HH:mm' : ' YYYY-MM-DD')}
          aria-label={(label ?? t.range) + ' ' + t.start}
          name={name && name + 'Start'}
          value={start}
          max={usable(end) && (!max || end < max) ? end : max}
          onChange={(e) => change([e.currentTarget.value, end])}
        />
        <span aria-hidden="true">–</span>
        <Picker
          {...props}
          value={end}
          onChange={(e) => change([start, e.currentTarget.value])}
          min={usable(start) && (!min || start > min) ? start : min}
          placeholder={t.end + (type === 'time' ? ' HH:mm' : ' YYYY-MM-DD')}
          aria-label={(label ?? t.range) + ' ' + t.end}
          name={name && name + 'End'}
        />
      </div>
    )
  }
}

function DateControl({ showTime, ...props }: BasePicker & Part & DateOptions & { showTime?: boolean }) {
  return showTime ? (
    <DateTimeField {...props} picker={undefined} format={undefined} />
  ) : (
    <DateField {...props} />
  )
}
export const DatePicker = Object.assign(styled('DatePicker', DateControl), {
  Range: styled('DatePicker', range('date')),
})
// Do not expose the internal interval or options of another picker family.
function TimeControl(props: BasePicker & Part) {
  return <TimeField {...props} />
}
const ColorField = picker('color')
function ColorControl(props: BasePicker & Part & ColorOptions) {
  return <ColorField {...props} />
}
export const TimePicker = Object.assign(styled('TimePicker', TimeControl), {
  Range: styled('TimePicker', range('time')),
})
export const ColorPicker = styled('ColorPicker', ColorControl)
