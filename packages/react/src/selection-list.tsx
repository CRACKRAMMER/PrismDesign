import type { Part } from './appearance'
import { useAppearance, type Appearance } from './appearance'
import { InternalCheckbox as Checkbox } from './checkbox'
import {
  useControllable,
  useSelection,
  type ListChoice,
  type SelectionProps,
} from '@crackrammer/prism-design-headless'
import { useId, useRef, useState, useLayoutEffect, type ReactNode, type KeyboardEvent } from 'react'
import { useMessages } from './locale'
import { InternalButton as Button } from './button'
import { InternalInput as Input } from './input'
import { InternalEmpty as Empty } from './basic'
import { FloatingPanel, type FloatingOptions } from './floating'
import s from './ui.module.css'

// The portal mounts after the trigger and is initially hidden until showPopover().
function revealOption(node: HTMLDivElement | null) {
  if (!node) return
  const win = node.ownerDocument.defaultView!
  const frame = win.requestAnimationFrame(() => node.scrollIntoView({ block: 'nearest' }))
  return () => win.cancelAnimationFrame(frame)
}

export type SelectionListProps = Appearance<'Select'> &
  SelectionProps &
  Omit<FloatingOptions, 'placement'> & {
    id?: string
    renderValue?: (items: ListChoice[]) => ReactNode
    label: string
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    searchable?: boolean
    showBulk?: boolean
    sheetWhen?: (width: number, count: number) => boolean
    renderOption?: (item: ListChoice, selected: boolean) => ReactNode
    placeholder?: string
    disabled?: boolean
  }
export const SelectionList = (p: SelectionListProps) => <List {...p} internal={false} />
export const InternalList = (p: SelectionListProps & Part) => <List {...p} internal />
function List({
  skin,
  internal,
  id: triggerId,
  renderValue,
  label,
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  searchable = true,
  showBulk = true,
  sheetWhen,
  renderOption,
  placeholder,
  disabled,
  container,
  gap,
  align,
  onEscapeKeyDown,
  allowSameLayerClick,
  ...props
}: SelectionListProps & Part & { internal: boolean }) {
  const { attrs, rest } = useAppearance('Select', props, internal)
  const t = useMessages()
  const model = useSelection(rest)
  const [open, setOpen] = useControllable(controlled, defaultOpen, onOpenChange)
  const anchor = useRef<HTMLButtonElement>(null),
    id = useId(),
    panelId = id + '-panel'
  const [width, setWidth] = useState(0)
  const sheet = open && !!sheetWhen?.(width, props.options.length)
  const showClose = sheet || !!props.multiple
  const options = Array.from(model.groups.values()).flat()
  const activeId = model.active ? id + '-' + options.indexOf(model.active) : undefined
  const selected = props.options.filter((o) => model.checked.has(o.value))
  useLayoutEffect(() => {
    if (!open) return
    const win = anchor.current!.ownerDocument.defaultView!
    const update = () => setWidth(win.innerWidth)
    update()
    win.addEventListener('resize', update)
    return () => win.removeEventListener('resize', update)
  }, [open])
  useLayoutEffect(() => {
    if (disabled && open) setOpen(false)
    if (!open) model.activate(undefined)
  }, [disabled, open, setOpen, model.activate])
  function choose(item: ListChoice) {
    if (item.disabled) return
    model.toggle(item.value)
    if (!props.multiple) setOpen(false)
  }
  function keys(e: KeyboardEvent<HTMLElement>) {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    const input = e.currentTarget.tagName === 'INPUT'
    if (e.key === 'Tab' && !showClose) {
      // Continue from the field in document order, not from the portal.
      anchor.current?.focus({ preventScroll: true })
      setOpen(false)
      return
    }
    if (e.key === 'Enter' || (!input && e.key === ' ')) {
      e.preventDefault()
      if (model.active && !e.repeat) choose(model.active)
    } else if (!input || !['Home', 'End'].includes(e.key)) model.navigate(e)
  }
  let i = 0
  return (
    <>
      <button
        type="button"
        {...(skin ?? attrs)}
        data-slot="select-trigger"
        className={s.input}
        ref={anchor}
        id={triggerId}
        data-selection-trigger=""
        disabled={disabled}
        aria-label={label}
        style={{ overflowWrap: 'anywhere', whiteSpace: 'normal' }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault()
            setOpen(true)
          }
        }}
        onClick={() => setOpen(!open)}
      >
        {selected.length
          ? (renderValue?.(selected) ?? selected.map((o) => o.label).join(', '))
          : (placeholder ?? t.choose)}
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>
      <FloatingPanel
        {...(skin ?? attrs)}
        className={s.listPanel}
        matchAnchorWidth
        data-simple={!searchable && !showClose ? '' : undefined}
        open={open && !disabled}
        anchor={anchor}
        container={container}
        gap={gap}
        align={align}
        onEscapeKeyDown={onEscapeKeyDown}
        placement={sheet ? 'sheet' : 'bottom'}
        allowSameLayerClick={allowSameLayerClick}
        onDismiss={() => setOpen(false)}
        focusOnOpen
        id={panelId}
      >
        <div className={s.stack} data-slot="selection">
          {searchable && (
            <Input
              data-pd-autofocus=""
              role="combobox"
              aria-autocomplete="list"
              aria-expanded="true"
              aria-controls={id}
              aria-activedescendant={activeId}
              aria-label={t.search + ' ' + label}
              value={model.search}
              onChange={(e) => {
                model.activate(undefined)
                model.setSearch(e.target.value)
              }}
              onKeyDown={keys}
            />
          )}
          {props.multiple && showBulk && <Checkbox label={t.selectAll} {...model.batch()} />}
          <div
            id={id}
            role="listbox"
            aria-label={label}
            aria-multiselectable={!!props.multiple}
            tabIndex={searchable ? -1 : 0}
            data-pd-autofocus={!searchable ? '' : undefined}
            aria-activedescendant={activeId}
            onKeyDown={keys}
            className={s.options}
          >
            {[...model.groups].map(([group, items]) => (
              <div key={group} role={group ? 'group' : undefined} aria-label={group || undefined}>
                {group && <strong>{group}</strong>}
                {items.map((item) => {
                  const checked = model.checked.has(item.value),
                    active = model.active === item
                  return (
                    <div
                      key={item.value}
                      id={id + '-' + i++}
                      ref={active ? revealOption : undefined}
                      role="option"
                      aria-selected={checked}
                      aria-disabled={!!item.disabled}
                      data-active={active}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => choose(item)}
                    >
                      {renderOption ? (
                        renderOption(item, checked)
                      ) : (
                        <>
                          {item.label}
                          {item.description && <small>{item.description}</small>}
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
          {!options.length && <Empty />}
          {showClose && <Button onClick={() => setOpen(false)}>{t.close}</Button>}
        </div>
      </FloatingPanel>
    </>
  )
}
