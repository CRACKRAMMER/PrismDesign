import type { Part } from './appearance'
import * as R from 'react'
import { InternalInput as Input, inputValue } from './input'
import { FloatingPanel } from './floating'
import { useMessages } from './locale'
import s from './ui.module.css'

type Props = Omit<R.ComponentProps<'input'>, 'size'> & Part & { htmlSize?: number; options: string[] }
export function Suggestions({ skin, htmlSize, options, ref, ...p }: Props) {
  const field = R.useRef<HTMLInputElement>(null)
  R.useImperativeHandle(ref, () => field.current!, [])
  const [query, setQuery] = R.useState(''),
    [open, setOpen] = R.useState(false),
    [cursor, setCursor] = R.useState(0)
  const t = useMessages(),
    id = R.useId()
  const matches = [...new Set(options)].filter((v) => v.toLowerCase().includes(query.toLowerCase()))
  const active = Math.min(cursor, matches.length - 1)
  const visible = open && !!matches.length && !p.disabled && !p.readOnly
  function search(value: string) {
    setQuery(value)
    setCursor(0)
    setOpen(true)
  }
  function choose(text: string) {
    inputValue(field.current!, text)
    field.current?.focus({ preventScroll: true })
    setOpen(false)
  }
  R.useLayoutEffect(() => {
    if (visible)
      field.current?.ownerDocument
        .getElementById(id + '-' + active)
        ?.scrollIntoView({ block: 'nearest' })
  }, [active, visible, id])
  return (
    <>
      <Input
        aria-label={p.id || p['aria-labelledby'] ? undefined : t.search}
        {...p}
        size={htmlSize}
        {...skin}
        ref={field}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-controls={visible ? id : undefined}
        aria-expanded={!!visible}
        aria-activedescendant={visible ? id + '-' + active : undefined}
        onClick={(e) => {
          p.onClick?.(e)
          if (!e.defaultPrevented) search(e.currentTarget.value)
        }}
        onChange={(e) => {
          p.onChange?.(e)
          search(e.currentTarget.value)
        }}
        onKeyDown={(e) => {
          p.onKeyDown?.(e)
          if (e.defaultPrevented || e.nativeEvent.isComposing || e.keyCode === 229) return
          if (e.key === 'Tab') setOpen(false)
          if (e.key === 'Enter' && visible) {
            e.preventDefault()
            choose(matches[active])
          }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            if (!visible) search(e.currentTarget.value)
            else setCursor((active + (e.key === 'ArrowUp' ? -1 : 1) + matches.length) % matches.length)
          }
        }}
        onBlur={(e) => {
          p.onBlur?.(e)
          setOpen(false)
        }}
      />
      <FloatingPanel
        {...skin}
        anchor={field}
        open={!!visible}
        onDismiss={() => setOpen(false)}
        restoreFocus={false}
        allowSameLayerClick
      >
        <div id={id} className={s.options} role="listbox" aria-label={t.options}>
          {matches.map((x, i) => (
            <div
              key={x}
              id={id + '-' + i}
              role="option"
              aria-selected={i === active}
              data-active={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(x)}
            >
              {x}
            </div>
          ))}
        </div>
      </FloatingPanel>
    </>
  )
}
