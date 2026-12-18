import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { useAppearance, type Appearance } from './appearance'
import { useMessages } from './locale'
import s from './ui.module.css'

/** Sizes are percentages of the space available to both panes, excluding the handle. */
export type SplitterProps = Omit<
  ComponentProps<'div'>,
  'children' | 'onChange' | 'defaultValue' | 'color'
> &
  Appearance<'Splitter'> & {
    children: [ReactNode, ReactNode]
    orientation?: 'horizontal' | 'vertical'
    value?: number
    defaultValue?: number
    min?: number
    max?: number
    step?: number
    onChange?: (value: number) => void
    disabled?: boolean
    label?: string
  }
const bound = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
export function Splitter({
  children,
  orientation = 'horizontal',
  value,
  defaultValue = 50,
  min = 10,
  max = 90,
  step = 2,
  onChange,
  label,
  disabled,
  ...props
}: SplitterProps) {
  const { attrs, rest } = useAppearance('Splitter', props)
  const id = useId()
  const t = useMessages()
  const [local, setLocal] = useState(defaultValue)
  const drag = useRef<{ id: number; start: number; ratio: number; scale: number } | null>(null)
  const vertical = orientation === 'vertical'
  const low = bound(Number.isFinite(min) ? min : 10, 0, 100)
  const high = bound(Number.isFinite(max) ? max : 90, low, 100)
  const ratio = bound(Number.isFinite(value ?? local) ? (value ?? local) : 50, low, high)
  const locked = disabled || low === high
  function change(next: number) {
    const result = bound(Math.round(next * 100) / 100, low, high)
    if (locked || result === ratio) return
    if (value === undefined) setLocal(result)
    onChange?.(result)
  }
  function direction(node: HTMLElement) {
    return !vertical && getComputedStyle(node).direction === 'rtl' ? -1 : 1
  }
  return (
    <div
      {...rest}
      {...attrs}
      data-orientation={orientation}
      className={[s.split, rest.className].filter(Boolean).join(' ')}
      style={{
        gridTemplateColumns: vertical ? 'minmax(0,1fr)' : ratio + 'fr auto ' + (100 - ratio) + 'fr',
        gridTemplateRows: vertical ? ratio + 'fr auto ' + (100 - ratio) + 'fr' : 'minmax(0,1fr)',
        ...attrs.style,
        ...rest.style,
      }}
    >
      <div data-slot="first" id={id}>
        {children[0]}
      </div>
      <div
        data-slot="handle"
        role="separator"
        aria-controls={id}
        aria-label={label ?? t.resize}
        aria-orientation={vertical ? 'horizontal' : 'vertical'}
        tabIndex={locked ? -1 : 0}
        aria-disabled={locked}
        aria-valuemin={low}
        aria-valuemax={high}
        aria-valuenow={ratio}
        aria-valuetext={ratio + '%'}
        onPointerDown={(e) => {
          if (locked || e.button !== 0 || !e.isPrimary) return
          const handle = e.currentTarget
          const axis = vertical ? 'height' : 'width'
          const length =
            handle.previousElementSibling!.getBoundingClientRect()[axis] +
            handle.nextElementSibling!.getBoundingClientRect()[axis]
          if (!length) return
          handle.setPointerCapture(e.pointerId)
          drag.current = {
            id: e.pointerId,
            start: vertical ? e.clientY : e.clientX,
            ratio,
            scale: (direction(handle) * 100) / length,
          }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (d?.id === e.pointerId)
            change(d.ratio + ((vertical ? e.clientY : e.clientX) - d.start) * d.scale)
        }}
        onLostPointerCapture={() => {
          drag.current = null
        }}
        onKeyDown={(e) => {
          if (locked) return
          const delta = (step > 0 && Number.isFinite(step) ? step : 2) * direction(e.currentTarget)
          if (e.key === 'Home') change(low)
          else if (e.key === 'End') change(high)
          else if (e.key === (vertical ? 'ArrowUp' : 'ArrowLeft')) change(ratio - delta)
          else if (e.key === (vertical ? 'ArrowDown' : 'ArrowRight')) change(ratio + delta)
          else return
          e.preventDefault()
        }}
      />
      <div data-slot="second">{children[1]}</div>
    </div>
  )
}
