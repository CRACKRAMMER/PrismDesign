import { styled, type Part } from './appearance'
export { DatePicker, TimePicker, ColorPicker } from './pickers'
import { Checkbox } from './checkbox'
import { InlineAction } from './inline-action'
import { useMessages } from './locale'
import { diffColumns } from './line-diff'
import * as R from 'react'
import { useControllable } from '@crackrammer/prism-design-headless'
import { InternalButton as Button } from './button'
import s from './ui.module.css'
type Div = R.ComponentProps<'div'>
type Entry = R.ComponentProps<'input'>
type Label = { label?: R.ReactNode }
function Icon({ skin, size = 18, ...p }: R.ComponentProps<'svg'> & { size?: number } & Part) {
  return (
    <svg
      {...skin}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      aria-hidden={!p['aria-label']}
      {...p}
    />
  )
}
const Link = ({ skin, ...p }: R.ComponentProps<'a'> & Part) => <a {...skin} {...p} />
function Typography({
  skin,
  as: Tag = 'p',
  ...p
}: R.HTMLAttributes<HTMLElement> & { as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'small' | 'kbd' } & Part) {
  return <Tag {...skin} {...p} />
}
function Flex({
  skin,
  vertical = false,
  compact = false,
  separator,
  children,
  align,
  justify,
  wrap = false,
  gap,
  style,
  className,
  ...p
}: Div &
  Part & {
    vertical?: boolean
    compact?: boolean
    separator?: R.ReactNode
    align?: R.CSSProperties['alignItems']
    justify?: R.CSSProperties['justifyContent']
    wrap?: boolean
    gap?: number | string
  }) {
  return (
    <div
      {...skin}
      {...p}
      data-compact={compact ? (vertical ? 'vertical' : 'horizontal') : undefined}
      className={[s.flex, className].filter(Boolean).join(' ')}
      style={{
        display: 'flex',
        flexDirection: vertical ? 'column' : 'row',
        flexWrap: wrap ? 'wrap' : 'nowrap',
        alignItems: align,
        justifyContent: justify,
        gap,
        ...skin?.style,
        ...style,
        ...(compact && { gap: 0, rowGap: 0, columnGap: 0 }),
      }}
    >
      {separator == null || compact
        ? children
        : R.Children.toArray(children).map((child, i) => (
            <R.Fragment key={R.isValidElement(child) ? (child.key ?? i) : i}>
              {i > 0 && (
                <span data-slot="separator" aria-hidden="true">
                  {separator}
                </span>
              )}
              {child}
            </R.Fragment>
          ))}
    </div>
  )
}
function Container({
  skin,
  as: Element = 'div',
  fluid = false,
  style,
  ...p
}: R.HTMLAttributes<HTMLElement> &
  Part & { as?: 'div' | 'header' | 'footer' | 'aside' | 'section'; fluid?: boolean }) {
  return (
    <Element
      {...skin}
      {...p}
      style={{ ...(!fluid && { maxWidth: 1120, marginInline: 'auto' }), ...style }}
    />
  )
}
function ScrollArea({
  skin,
  children,
  onRefresh,
  style,
  onTouchStart,
  onTouchEnd,
  onTouchCancel,
  ...rest
}: Div & Part & { onRefresh?: () => void | Promise<void> }) {
  const start = R.useRef<{ x: number; y: number; id: number } | null>(null)
  const pending = R.useRef(false)
  const [busy, setBusy] = R.useState(false)
  const [failed, setFailed] = R.useState(false)
  const t = useMessages()
  async function refresh() {
    if (!onRefresh || pending.current) return
    pending.current = true
    setBusy(true)
    setFailed(false)
    try {
      await onRefresh()
    } catch {
      setFailed(true)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  return (
    <div
      {...skin}
      {...rest}
      data-refreshable={onRefresh ? '' : undefined}
      style={{
        overflow: 'auto',
        maxHeight: 320,
        overscrollBehaviorY: onRefresh ? 'contain' : undefined,
        ...style,
      }}
      onTouchStart={(e) => {
        onTouchStart?.(e)
        start.current = null
        if (
          !onRefresh ||
          pending.current ||
          e.defaultPrevented ||
          e.touches.length !== 1 ||
          (e.target as Element).closest('[data-refreshable]') !== e.currentTarget
        )
          return
        for (let n: HTMLElement | null = e.target as HTMLElement; n; n = n.parentElement) {
          if (n.scrollTop > 0) return
          if (n === e.currentTarget) break
        }
        const f = e.touches[0]
        start.current = { x: f.clientX, y: f.clientY, id: f.identifier }
      }}
      onTouchCancel={(e) => {
        start.current = null
        onTouchCancel?.(e)
      }}
      onTouchEnd={(e) => {
        onTouchEnd?.(e)
        const point = start.current
        start.current = null
        const f = e.changedTouches[0]
        if (
          !point ||
          !f ||
          point.id !== f.identifier ||
          e.defaultPrevented ||
          e.touches.length ||
          e.currentTarget.scrollTop > 0
        )
          return
        const dy = f.clientY - point.y
        if (dy > 75 && dy > Math.abs(f.clientX - point.x)) void refresh()
      }}
    >
      {onRefresh && (
        <Button loading={busy} onClick={refresh}>
          {failed ? t.retry : t.refresh}
        </Button>
      )}
      {children}
    </div>
  )
}
function Skeleton({
  skin,
  loading = true,
  active = false,
  avatar = false,
  rows = 1,
  widths = [],
  children,
  ...p
}: Div &
  Part & {
    loading?: boolean
    active?: boolean
    avatar?: boolean
    rows?: number
    widths?: readonly R.CSSProperties['width'][]
  }) {
  const t = useMessages()
  if (!loading) return <>{children}</>
  const count = Number.isFinite(rows) ? Math.max(1, Math.floor(rows)) : 1
  return (
    <div {...skin} role="status" aria-label={t.loading} {...p} data-active={active}>
      {avatar && <span aria-hidden="true" data-slot="avatar" />}
      <div aria-hidden="true" data-slot="lines">
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            data-slot="line"
            style={{ width: widths[i] ?? (count > 1 && i === count - 1 ? '62%' : '100%') }}
          />
        ))}
      </div>
    </div>
  )
}
function Grid({ skin, columns = 2, style, ...p }: Div & { columns?: number | 'auto' } & Part) {
  return (
    <div
      {...skin}
      style={{
        display: 'grid',
        gridTemplateColumns:
          columns === 'auto'
            ? 'repeat(auto-fit,minmax(min(100%,220px),1fr))'
            : 'repeat(' + columns + ',minmax(0,1fr))',

        ...style,
      }}
      {...p}
    />
  )
}
const Divider = ({ skin, ...p }: R.ComponentProps<'hr'> & Part) => <hr {...skin} {...p} />
function Textarea({ skin, className, ...p }: R.ComponentProps<'textarea'> & Part) {
  return (
    <textarea
      {...skin}
      {...p}
      data-slot="textarea"
      className={[s.input, className].filter(Boolean).join(' ')}
    />
  )
}
export { Checkbox, Radio, Switch, type CheckboxProps } from './checkbox'
export { Card, type CardProps } from './card'

const Slider = ({ skin, nativeAppearance, ...p }: Entry & Part & { nativeAppearance?: boolean }) => (
  <input
    {...skin}
    {...p}
    data-slot="slider"
    data-native-appearance={nativeAppearance || undefined}
    type="range"
  />
)
function Avatar({
  skin,
  src,
  alt = '',
  size = 36,
  ...p
}: R.ComponentProps<'img'> & { size?: number } & Part) {
  const [failed, fail] = R.useState<string>()
  return src && src !== failed ? (
    <img
      {...skin}
      alt={alt}
      src={src}
      width={size}
      height={size}
      {...p}
      onError={(event) => {
        fail(src)
        p.onError?.(event)
      }}
      style={{ objectFit: 'cover', ...skin?.style, ...p.style }}
    />
  ) : (
    <span
      {...skin}
      className={[s.tag, p.className].filter(Boolean).join(' ')}
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      style={{ height: size, minWidth: size, justifyContent: 'center', ...skin?.style, ...p.style }}
    >
      {Array.from(alt).slice(0, 2).join('')}
    </span>
  )
}
function Tag({
  skin,
  children,
  onRemove,
  className,
  ...p
}: R.ComponentProps<'span'> & { onRemove?: () => void } & Part) {
  const t = useMessages()
  return (
    <span {...skin} {...p} data-slot="tag" className={[s.tag, className].filter(Boolean).join(' ')}>
      {children}
      {onRemove && (
        <InlineAction
          icon="close"
          label={typeof children === 'string' ? t.remove + ' ' + children : t.remove}
          onClick={(event) => {
            event.stopPropagation()
            onRemove()
          }}
        />
      )}
    </span>
  )
}
const Image = ({ skin, ...p }: R.ComponentProps<'img'> & { alt: string } & Part) => (
  <img {...skin} loading="lazy" {...p} style={{ maxWidth: '100%', ...skin?.style, ...p.style }} />
)
const Spinner = ({ skin, label }: { label?: string } & Part) => {
  const t = useMessages()
  return <span {...skin} role="status" aria-label={label ?? t.loading} className={s.spinner} />
}
const Progress = ({ skin, ...p }: R.ComponentProps<'progress'> & Part) => (
  <progress {...skin} max={100} {...p} data-slot="progress" />
)
function Empty({
  skin,
  children,
  title,
  description,
  icon,
  action,
  ...p
}: Omit<Div, 'title'> &
  Part & {
    title?: R.ReactNode
    description?: R.ReactNode
    icon?: R.ReactNode
    action?: R.ReactNode
  }) {
  const t = useMessages()
  const art =
    icon === undefined && children === undefined && skin?.['data-pd-component'] === 'Empty' ? (
      <svg
        width="80"
        height="64"
        viewBox="0 0 80 64"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <ellipse cx="40" cy="56" rx="35" ry="5" fill="currentColor" opacity=".08" stroke="none" />
        <path
          d="M9 35 22 16h36l13 19v15a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4z"
          fill="var(--pd-canvas)"
          stroke="var(--pd-muted)"
        />
        <path d="M25 36V12l5-5h23a2 2 0 0 1 2 2v27" fill="var(--pd-surface)" />
        <path d="M32 17h16m-16 7h10" />
        <path
          d="M9 35h19l5 7h14l5-7h19v15a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4z"
          fill="var(--pd-surface)"
          stroke="var(--pd-muted)"
        />
      </svg>
    ) : (
      icon
    )
  return (
    <div {...skin} {...p} className={[s.empty, p.className].filter(Boolean).join(' ')}>
      {art != null && (
        <div data-slot="icon" aria-hidden="true">
          {art}
        </div>
      )}
      <div role="status">
        <div data-slot="title">{title ?? children ?? t.empty}</div>
        {description != null && <div data-slot="description">{description}</div>}
      </div>
      {action != null && <div data-slot="action">{action}</div>}
    </div>
  )
}
export type ValidationErrors = Record<string, string>
type Rule = (data: FormData) => string | undefined | Promise<string | undefined>
type FormBaseProps = R.ComponentProps<'form'> & {
  rules?: Record<string, Rule>
  validateOn?: 'change' | 'submit'
  scrollToError?: boolean
  onValuesChange?: (data: FormData, field: string) => void
  validate?: (data: FormData) => ValidationErrors | Promise<ValidationErrors>
  onValid?: (data: FormData) => void | Promise<void>
}
type Listener = (data: FormData) => void
const Values = R.createContext<((listener: Listener) => () => void) | null>(null)
function Watch({ children }: { children: (values: FormData) => R.ReactNode }) {
  const subscribe = R.useContext(Values)
  const [data, record] = R.useState<FormData | null>(null)
  R.useLayoutEffect(() => subscribe?.(record), [subscribe])
  return data ? <>{children(data)}</> : null
}
type ListFields = { key: number; name: string; index: number }
function FormList({
  name,
  initialCount = 1,
  children,
}: {
  name: string
  initialCount?: number
  children: (
    fields: ListFields[],
    actions: {
      add: () => void
      remove: (index: number) => void
      move: (from: number, to: number) => void
    },
  ) => R.ReactNode
}) {
  const initial = () =>
    Array.from(
      { length: Number.isFinite(initialCount) ? Math.max(0, Math.floor(initialCount)) : 0 },
      (_, i) => i,
    )
  const [keys, setKeys] = R.useState(initial)
  const next = R.useRef(keys.length)
  const marker = R.useRef<HTMLSpanElement>(null)
  R.useLayoutEffect(() => {
    const form = marker.current?.closest('form')
    const reset = () => {
      const ids = initial()
      next.current = ids.length
      setKeys(ids)
    }
    form?.addEventListener('reset', reset)
    return () => form?.removeEventListener('reset', reset)
  }, [initialCount])
  const refresh = R.useContext(Refresh)
  const previous = R.useRef(keys)
  R.useLayoutEffect(() => {
    if (previous.current !== keys) refresh?.(name)
    previous.current = keys
  }, [keys, refresh, name])
  return (
    <>
      <span ref={marker} hidden />
      {children(
        keys.map((key, index) => ({ key, index, name: name + '[' + index + ']' })),
        {
          add: () => {
            const key = next.current++
            setKeys((prev) => [...prev, key])
          },
          remove: (i) =>
            setKeys((prev) =>
              Number.isInteger(i) && i >= 0 && i < prev.length
                ? prev.filter((_, index) => index !== i)
                : prev,
            ),
          move: (from, to) =>
            setKeys((prev) => {
              if (
                !Number.isInteger(from) ||
                !Number.isInteger(to) ||
                from === to ||
                from < 0 ||
                to < 0 ||
                from >= prev.length ||
                to >= prev.length
              )
                return prev
              const copy = prev.slice()
              copy.splice(to, 0, ...copy.splice(from, 1))
              return copy
            }),
        },
      )}
    </>
  )
}
const Refresh = R.createContext<((name: string) => void) | null>(null)
const Errors = R.createContext<ValidationErrors>({})
function Form({
  skin,
  validate,
  rules,
  validateOn = 'submit',
  scrollToError = true,
  onValuesChange,
  ref,
  onValid,
  onSubmit,
  onChange,
  onReset,
  children,
  ...p
}: FormBaseProps & Part) {
  const [errors, set] = R.useState<ValidationErrors>({})
  const version = R.useRef(0)
  const node = R.useRef<HTMLFormElement>(null)
  R.useImperativeHandle(ref, () => node.current!, [])
  const listeners = R.useRef(new Set<Listener>())
  const subscribe = R.useCallback((listener: Listener) => {
    listeners.current.add(listener)
    const form = node.current
    if (form) listener(new form.ownerDocument.defaultView!.FormData(form))
    return () => {
      listeners.current.delete(listener)
    }
  }, [])
  function record(data: FormData) {
    for (const listener of listeners.current) listener(data)
  }
  const refresh = (name?: string) => {
    const form = node.current
    if (!form) return
    const data = new form.ownerDocument.defaultView!.FormData(form)
    record(data)
    if (name && validateOn === 'change') return void run(form, data, false)
    version.current++
    set((old) => {
      if (!Object.keys(old).length) return old
      if (!name) return {}
      return Object.fromEntries(
        Object.entries(old).filter(([key]) => key !== name && !key.startsWith(name + '[')),
      )
    })
  }
  R.useLayoutEffect(() => {
    refresh()
  }, [])
  async function run(form: HTMLFormElement, data: FormData, submit: boolean) {
    const ticket = ++version.current
    try {
      const results = await Promise.all(
        Object.entries(rules ?? {}).map(async ([name, rule]) => [name, await rule(data)] as const),
      )
      const custom = await validate?.(data)
      if (ticket !== version.current || !form.isConnected) return
      const errors = Object.fromEntries(
        [...results, ...Object.entries(custom ?? {})].filter(([, msg]) => msg?.trim()),
      ) as ValidationErrors
      set(errors)
      if (!submit) return
      if (!Object.keys(errors).length) await onValid?.(data)
      else {
        const input = Array.from(form.elements).find(
          (el) =>
            Object.hasOwn(errors, el.getAttribute('name') ?? '') &&
            el.matches(
              'input:not([type=hidden]):enabled,select:enabled,textarea:enabled,button:enabled',
            ),
        ) as HTMLElement | undefined
        input?.focus({ preventScroll: true })
        if (scrollToError) input?.scrollIntoView({ block: 'nearest' })
      }
    } catch (err) {
      if (version.current === ticket) set({ _form: String(err) })
    }
  }
  return (
    <form
      {...skin}
      {...p}
      ref={node}
      className={[s.stack, p.className].filter(Boolean).join(' ')}
      onReset={(e) => {
        onReset?.(e)
        if (!e.defaultPrevented) {
          version.current++
          queueMicrotask(refresh)
        }
      }}
      onChange={(e) => {
        onChange?.(e)
        const form = e.currentTarget
        if (
          !listeners.current.size &&
          !onValuesChange &&
          validateOn !== 'change' &&
          !rules &&
          !validate &&
          !onValid
        )
          return
        const data = new form.ownerDocument.defaultView!.FormData(form)
        record(data)
        onValuesChange?.(data, (e.target as Element).getAttribute('name') ?? '')
        if (validateOn === 'change') void run(form, data, false)
        else {
          version.current++
          if (Object.keys(errors).length) set({})
        }
      }}
      onSubmit={(e) => {
        onSubmit?.(e)
        if (e.defaultPrevented || (!rules && !validate && !onValid)) return
        e.preventDefault()
        const form = e.currentTarget
        return run(
          form,
          new form.ownerDocument.defaultView!.FormData(form, (e.nativeEvent as SubmitEvent).submitter),
          true,
        )
      }}
    >
      <Refresh.Provider value={refresh}>
        <Values.Provider value={subscribe}>
          <Errors.Provider value={errors}>{children}</Errors.Provider>
        </Values.Provider>
      </Refresh.Provider>
      {errors._form && <div role="alert">{errors._form}</div>}
    </form>
  )
}
function Field({ label, error, children }: Label & R.PropsWithChildren<{ error?: R.ReactNode }>) {
  const fallback = R.useId(),
    errors = R.useContext(Errors)
  const input = R.isValidElement<Entry>(children) ? children : null
  const group = input?.type === Checkbox.Group
  const id = input?.props.id ?? fallback
  const reason = error ?? (input?.props.name ? errors[input.props.name] : undefined)
  return (
    <div data-slot="form-item" className={s.stack}>
      {group ? <span id={id + '-label'}>{label}</span> : <label htmlFor={id}>{label}</label>}
      {input
        ? R.cloneElement(input, {
            id,
            ...(group ? { 'aria-labelledby': input.props['aria-labelledby'] ?? id + '-label' } : {}),
            'aria-invalid': !!reason,
            'aria-describedby':
              [input.props['aria-describedby'], reason && id + '-error'].filter(Boolean).join(' ') ||
              undefined,
          })
        : children}
      {reason && (
        <div role="alert" id={id + '-error'}>
          {reason}
        </div>
      )}
    </div>
  )
}
function Rating({
  skin,
  max = 5,
  onChange,
  value,
}: {
  max?: number
  value?: number
  onChange?: (v: number) => void
} & Part) {
  const t = useMessages()
  const count = Number.isFinite(max) ? Math.max(0, Math.floor(max)) : 5
  const [rating, setRating] = useControllable(value, 0, onChange)
  const score = Math.min(count, Math.max(0, Math.ceil(rating) || 0))
  const dragged = R.useRef(false)
  function choose(next: number) {
    if (next !== score) setRating(next)
  }
  return (
    <Flex wrap align="center" skin={skin}>
      {Array.from({ length: count }, (_, i) => (
        <Button
          key={i}
          aria-label={i + 1 + ' ' + t.stars}
          aria-pressed={score > i}
          tabIndex={i === Math.max(0, score - 1) ? 0 : -1}
          style={{ touchAction: 'pan-y pinch-zoom' }}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return
            dragged.current = false
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerUp={(event) => {
            const button = event.currentTarget
            if (!button.hasPointerCapture(event.pointerId)) return
            const target = button.ownerDocument
              .elementFromPoint(event.clientX, event.clientY)
              ?.closest('button')
            dragged.current = target !== button
            if (!target || !dragged.current || target.parentElement !== button.parentElement) return
            target.focus({ preventScroll: true })
            choose(Array.from(button.parentElement!.children).indexOf(target) + 1)
          }}
          onClick={(event) => {
            // Captured pointers deliver click to the pressed star after a drag.
            if (!event.detail || !dragged.current) choose(i + 1)
          }}
          onKeyDown={(event) => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return
            const button = event.currentTarget
            const rtl = getComputedStyle(button).direction === 'rtl'
            let next = i + 1
            if (event.key === 'Home') next = 1
            else if (event.key === 'End') next = count
            else if (event.key === 'ArrowUp' || event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) next++
            else if (event.key === 'ArrowDown' || event.key === (rtl ? 'ArrowRight' : 'ArrowLeft'))
              next--
            else return
            event.preventDefault()
            if (next < 1 || next > count) return
            button.parentElement?.querySelectorAll('button')[next - 1]?.focus()
            choose(next)
          }}
        >
          ★
        </Button>
      ))}
    </Flex>
  )
}
function Breadcrumb({ skin, children }: R.PropsWithChildren & Part) {
  return (
    <nav {...skin} aria-label={useMessages().breadcrumb} className={s.group}>
      {R.Children.toArray(children).map((x, i) => (
        <R.Fragment key={i}>
          {i > 0 && <span aria-hidden>/</span>}
          {x}
        </R.Fragment>
      ))}
    </nav>
  )
}
const Collapse = ({ skin, label, children, ...p }: R.ComponentProps<'details'> & Label & Part) => (
  <details {...skin} data-slot="collapse" {...p}>
    <summary>{label}</summary>
    {children}
  </details>
)
const CodeBlock = ({ skin, children }: R.PropsWithChildren & Part) => (
  <pre {...skin} className={s.panel} style={{ overflow: 'auto' }}>
    <code>{children}</code>
  </pre>
)
function DiffViewer({ skin, before, after }: { before: string; after: string } & Part) {
  const [left, right] = R.useMemo(() => diffColumns(before, after), [before, after])
  return (
    <Grid style={{ gap: 'var(--pd-gap,12px)' }}>
      <CodeBlock skin={skin}>{left}</CodeBlock>
      <CodeBlock skin={skin}>{right}</CodeBlock>
    </Grid>
  )
}
const Watermark = ({ skin, text, children }: R.PropsWithChildren<{ text: string }> & Part) => (
  <div {...skin} style={{ position: 'relative', ...skin?.style }}>
    {children}
    <span
      aria-hidden
      data-slot="watermark-text"
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'center',

        transform: 'rotate(-22deg)',
      }}
    >
      {text}
    </span>
  </div>
)

const StyledIcon = styled('Icon', Icon)
const StyledLink = styled('Link', Link)
const StyledTypography = styled('Typography', Typography)
const StyledFlex = styled('Flex', Flex)
const StyledContainer = styled('Container', Container)
const StyledScrollArea = styled('ScrollArea', ScrollArea)
const StyledSkeleton = styled('Skeleton', Skeleton)
const StyledGrid = styled('Grid', Grid)
const StyledDivider = styled('Divider', Divider)
const StyledTextarea = styled('Textarea', Textarea)
const StyledSlider = styled('Slider', Slider)
const StyledAvatar = styled('Avatar', Avatar)
const StyledTag = styled('Tag', Tag)
const StyledImage = styled('Image', Image)
const StyledSpinner = styled('Spinner', Spinner)
const StyledProgress = styled('Progress', Progress)
const StyledEmpty = styled('Empty', Empty)
const StyledForm = Object.assign(styled('Form', Form), { Item: Field, Watch, List: FormList })
const StyledRating = styled('Rating', Rating)
const StyledBreadcrumb = styled('Breadcrumb', Breadcrumb)
const StyledCollapse = styled('Collapse', Collapse)
const StyledCodeBlock = styled('CodeBlock', CodeBlock)
const StyledDiffViewer = styled('DiffViewer', DiffViewer)
const StyledWatermark = styled('Watermark', Watermark)
export { Flex as InternalFlex, Empty as InternalEmpty }
export type FormProps = FormBaseProps & import('./appearance').Appearance<'Form'>
export {
  StyledIcon as Icon,
  StyledLink as Link,
  StyledTypography as Typography,
  StyledFlex as Flex,
  StyledContainer as Container,
  StyledScrollArea as ScrollArea,
  StyledSkeleton as Skeleton,
  StyledGrid as Grid,
  StyledDivider as Divider,
  StyledTextarea as Textarea,
  StyledSlider as Slider,
  StyledAvatar as Avatar,
  StyledTag as Tag,
  StyledImage as Image,
  StyledSpinner as Spinner,
  StyledProgress as Progress,
  StyledEmpty as Empty,
  StyledForm as Form,
  StyledRating as Rating,
  StyledBreadcrumb as Breadcrumb,
  StyledCollapse as Collapse,
  StyledCodeBlock as CodeBlock,
  StyledDiffViewer as DiffViewer,
  StyledWatermark as Watermark,
}
