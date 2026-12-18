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
    (C extends 'DatePicker' ? { showTime?: boolean } : {})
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
function localDate() {
  const d = new Date()
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
}
function valid(input: HTMLInputElement, kind: Kind, value: string) {
  if (!value) return !input.required
  if (kind === 'color') return /^#[a-f0-9]{6}$/i.test(value)
  // Use the platform constraint engine off-screen, never its picker UI.
  const probe = input.ownerDocument.createElement('input')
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
  min,
  max,
}: {
  month: string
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
            data-pd-autofocus={date === value ? '' : undefined}
            style={{ gridColumnStart: i === 0 ? start + 1 : undefined }}
            preset={date === value ? 'primary' : undefined}
            variant={date === value ? 'solid' : 'text'}
            disabled={!!((min && date < min) || (max && date > max))}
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
function ColorPanel({ value, change }: { value: string; change: (v: string) => void }) {
  const t = useMessages()
  return (
    <>
      <div className={s.palette}>
        {colors.map((color) => (
          <button
            type="button"
            className={s.swatch}
            key={color}
            aria-label={color}
            aria-pressed={color === value}
            style={{ background: color }}
            onClick={() => change(color)}
          />
        ))}
      </div>
      {['R', 'G', 'B'].map((key, i) => {
        const start = 1 + i * 2
        const n = parseInt(value.slice(start, start + 2), 16)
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
        <span className={s.swatch} style={{ flex: 1, background: value }} />
        <output aria-label={t.color}>{value}</output>
      </span>
    </>
  )
}
function PanelInput({ skin, htmlSize, kind, ref, ...props }: BasePicker & Part & { kind: Kind }) {
  const t = useMessages()
  const [open, show] = R.useState(false)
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
    kind === 'color' ? t.color : kind === 'time' ? t.time : kind === 'date' ? t.date : t.dateTime
  const [typedColor, setTypedColor] = R.useState(String(props.defaultValue ?? ''))
  const swatch = String(props.value ?? typedColor)
  const [clockMode, setClockMode] = R.useState(false)
  const disabled = props.disabled || props.readOnly
  const min = String(props.min ?? ''),
    max = String(props.max ?? '')
  const seconds = !!(Number(props.step) % 60 || time.length > 5 || min.split(':').length > 2)
  const draft =
    kind === 'color' ? color : kind === 'time' ? time : kind === 'date' ? date : date + 'T' + time
  const check = R.useCallback(() => {
    const input = field.current!
    input.setCustomValidity(input.value && !valid(input, kind, input.value) ? t.invalidValue : '')
  }, [kind, t])
  R.useLayoutEffect(() => {
    check()
    if (disabled) show(false)
  })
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
    const raw = field.current!.value
    const current = raw && valid(field.current!, kind, raw) ? raw : min
    const day = datePart && current ? current.slice(0, 10) : localDate()
    const clamped = max && day > max.slice(0, 10) ? max.slice(0, 10) : day
    setMonth(clamped.slice(0, 7))
    setDate(clamped)
    setTime(timePart && current ? current.split('T').pop()!.slice(0, 8) : '00:00')
    setColor(kind === 'color' && /^#[0-9a-f]{6}$/i.test(raw) ? raw.toLowerCase() : '#000000')
    setClockMode(false)
    show(true)
  }
  function commit(value: string) {
    inputValue(field.current!, value)
    show(false)
    field.current?.focus({ preventScroll: true })
  }
  const parts = time.split(':')
  function clock(i: number, v: string) {
    const next = [parts[0], parts[1], ...(seconds ? [parts[2] ?? '00'] : [])]
    next[i] = v
    setTime(next.join(':'))
  }
  const acceptable = !open || !field.current || valid(field.current, kind, draft)
  return (
    <div ref={host} className={s.picker} data-slot="picker" data-kind={kind}>
      <Input
        placeholder={formats[kind]}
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
                background: /^#[0-9a-f]{6}$/i.test(swatch)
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
        <div className={s.pickerBox}>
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
            {datePart && (
              <div
                className={s.dateView}
                inert={clockMode}
                style={{ visibility: clockMode ? 'hidden' : undefined }}
              >
                <div className={s.row}>
                  <Button
                    aria-label={t.previousMonth}
                    disabled={month === '0001-01' || (!!min && month <= min.slice(0, 7))}
                    onClick={() => setMonth(shift(month, -1))}
                  >
                    ‹
                  </Button>
                  <strong aria-live="polite">{month}</strong>
                  <Button
                    aria-label={t.nextMonth}
                    disabled={month === '9999-12' || (!!max && month >= max.slice(0, 7))}
                    onClick={() => setMonth(shift(month, 1))}
                  >
                    ›
                  </Button>
                </div>
                <CalendarGrid
                  month={month}
                  min={min.slice(0, 10)}
                  max={max.slice(0, 10)}
                  value={date}
                  onChange={(v) => {
                    if (kind === 'date' && valid(field.current!, kind, v)) commit(v)
                    else {
                      setDate(v)
                      if (kind === 'datetime-local') {
                        setClockMode(true)
                        requestAnimationFrame(() =>
                          document
                            .getElementById(id)
                            ?.querySelector<HTMLElement>('[data-slot=time-columns] [aria-pressed=true]')
                            ?.focus({ preventScroll: true }),
                        )
                      }
                    }
                  }}
                />
              </div>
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
          {kind === 'color' && <ColorPanel value={color} change={setColor} />}
          {!acceptable && (
            <div role="alert" className={s.hint}>
              {t.invalidValue}
            </div>
          )}
          <div className={s.row}>
            <Button size="small" variant="text" onClick={() => commit('')}>
              {t.clear}
            </Button>
            {kind !== 'date' && <output>{timePart ? time : ''}</output>}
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
  return function Picker({ native, skin, htmlSize, ...p }: BasePicker & Part) {
    return native ? (
      <Input {...p} size={htmlSize} {...skin} type={kind} />
    ) : (
      <PanelInput {...p} htmlSize={htmlSize} skin={skin} kind={kind} />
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
    min,
    max,
  }: Part & {
    name?: string
    label?: string
    native?: boolean
    disabled?: boolean
    required?: boolean
    min?: string
    max?: string
  }) {
    const t = useMessages()
    const [start, setStart] = R.useState('')
    const root = R.useRef<HTMLDivElement>(null)
    R.useEffect(() => {
      const form = root.current?.closest('form')
      const clear = () => setStart('')
      form?.addEventListener('reset', clear)
      return () => form?.removeEventListener('reset', clear)
    }, [])
    const props = { native, disabled, required, max, skin }
    return (
      <div {...skin} ref={root} className={s.range} role="group" aria-label={label ?? t.range}>
        <Picker
          {...props}
          min={min}
          placeholder={t.start + (type === 'time' ? ' HH:mm' : ' YYYY-MM-DD')}
          aria-label={(label ?? t.range) + ' ' + t.start}
          name={name && name + 'Start'}
          onChange={(e) => setStart(e.currentTarget.validity.valid ? e.currentTarget.value : '')}
        />
        <span aria-hidden="true">–</span>
        <Picker
          {...props}
          min={start && (!min || start > min) ? start : min}
          placeholder={t.end + (type === 'time' ? ' HH:mm' : ' YYYY-MM-DD')}
          aria-label={(label ?? t.range) + ' ' + t.end}
          name={name && name + 'End'}
        />
      </div>
    )
  }
}

function DateControl({ showTime, ...props }: BasePicker & Part & { showTime?: boolean }) {
  return showTime ? <DateTimeField {...props} /> : <DateField {...props} />
}
export const DatePicker = Object.assign(styled('DatePicker', DateControl), {
  Range: styled('DatePicker', range('date')),
})
export const TimePicker = Object.assign(styled('TimePicker', TimeField), {
  Range: styled('TimePicker', range('time')),
})
export const ColorPicker = styled('ColorPicker', picker('color'))
