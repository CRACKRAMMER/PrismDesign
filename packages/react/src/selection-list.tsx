import type { Part } from './appearance'
import { useAppearance, type Appearance } from './appearance'
import { InternalCheckbox as Checkbox } from './checkbox'
import {
  useControllable,
  useSelection,
  type ListChoice,
  type SelectionProps,
} from '@crackrammer/prism-design-headless'
import {
  useId,
  useMemo,
  useRef,
  useState,
  useLayoutEffect,
  type ReactNode,
  type KeyboardEvent,
} from 'react'
import { useMessages } from './locale'
import { InternalButton as Button } from './button'
import { InternalInput as Input } from './input'
import { InternalEmpty as Empty } from './basic'
import { FloatingPanel, type FloatingOptions } from './floating'
import s from './ui.module.css'

// Only move the listbox. A page or modal around a portalled list must stay put.
// Width changes can rewrap earlier rows without changing the active option.
function useActiveVisibility(
  box: HTMLDivElement | null,
  index: number,
  rowHeight: number | null,
  search: string,
  activeValue?: string,
) {
  useLayoutEffect(() => {
    if (!box || index < 0) return
    const win = box.ownerDocument.defaultView!
    const option =
      rowHeight == null ? box.querySelector<HTMLElement>('[role=option][data-active=true]') : null
    if (!option && rowHeight == null) return
    function bounds(el: HTMLDivElement) {
      if (rowHeight !== null)
        return [index * rowHeight - el.scrollTop, (index + 1) * rowHeight - el.scrollTop]
      const origin = el.getBoundingClientRect().top + el.clientTop
      const rect = option!.getBoundingClientRect()
      return [rect.top - origin, rect.bottom - origin]
    }
    let follow = true,
      lastPosition = box.scrollTop
    const reveal = () => {
      if (!follow || !box.clientHeight) return
      const [top, bottom] = bounds(box)
      if (top < -0.5) box.scrollTop += top
      else if (bottom > box.clientHeight + 0.5) box.scrollTop += Math.min(top, bottom - box.clientHeight)
      lastPosition = box.scrollTop
    }
    const remember = () => {
      // A queued scroll event can arrive after a width change but before ResizeObserver.
      if (box.scrollTop === lastPosition) return
      lastPosition = box.scrollTop
      const [top, bottom] = bounds(box)
      follow = bottom > 0 && top < box.clientHeight
    }
    reveal()
    // Initial observation also covers the portal becoming visible.
    const observer = new win.ResizeObserver(reveal)
    observer.observe(box)
    for (const group of box.children) observer.observe(group)
    box.addEventListener('scroll', remember, { passive: true })
    return () => {
      observer.disconnect()
      box.removeEventListener('scroll', remember)
    }
  }, [box, index, rowHeight, search, activeValue])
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
    tokenSeparators?: readonly string[]
    /** Fixed row height for ungrouped long lists. */
    virtual?: boolean | { itemHeight: number }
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
  tokenSeparators,
  virtual,
  showBulk = true,
  sheetWhen,
  renderOption,
  placeholder,
  disabled,
  container,
  gap,
  viewportPadding,
  flipThreshold,
  minWidth,
  maxHeight,
  align,
  onEscapeKeyDown,
  allowSameLayerClick,
  ...props
}: SelectionListProps & Part & { internal: boolean }) {
  const { attrs, rest } = useAppearance('Select', props, internal)
  const t = useMessages()
  const model = useSelection(rest)
  const [requestedOpen, setOpen] = useControllable(controlled, defaultOpen, onOpenChange)
  const open = requestedOpen && !disabled
  const anchor = useRef<HTMLButtonElement>(null),
    id = useId(),
    panelId = id + '-panel'
  const [width, setWidth] = useState(0)
  const sheet = open && !!sheetWhen?.(width, props.options.length)
  const showClose = sheet || !!props.multiple
  const options = model.flat

  const selected = useMemo(
    () => model.choices.filter((o) => model.checked.has(o.value)),
    [model.choices, model.checked],
  )
  const [box, attachBox] = useState<HTMLDivElement | null>(null)
  const [top, scroll] = useState(0)
  const virtualized = !!virtual && model.groups.size === 1 && model.groups.has('')
  const rowHeight =
    typeof virtual === 'object' && Number.isFinite(virtual.itemHeight)
      ? Math.max(24, virtual.itemHeight)
      : 40
  const start = virtualized
    ? Math.min(Math.max(0, options.length - 1), Math.max(0, Math.floor(top / rowHeight) - 4))
    : 0
  const end = virtualized
    ? Math.min(options.length, start + Math.ceil(360 / rowHeight) + 9)
    : options.length
  const activeIndex = useMemo(
    () => (model.active ? options.indexOf(model.active) : -1),
    [options, model.active],
  )
  const activeId = activeIndex >= start && activeIndex < end ? id + '-' + activeIndex : undefined
  useActiveVisibility(
    open ? box : null,
    activeIndex,
    virtualized ? rowHeight : null,
    model.search,
    model.active?.value,
  )
  // A new listbox starts at zero even if the previous portal was scrolled.
  // Read the post-reveal offset before paint, including on a virtualization change.
  useLayoutEffect(() => {
    scroll(virtualized && box ? box.scrollTop : 0)
  }, [box, virtualized])
  function search(value: string) {
    model.activate(undefined)
    if (props.tags && props.multiple && tokenSeparators?.some(Boolean)) {
      const parts = value.split(
        new RegExp(
          '(' +
            tokenSeparators
              .filter(Boolean)
              .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
              .join('|') +
            ')',
        ),
      )
      if (parts.length > 1) {
        const complete = parts.slice(0, -1).filter((_, i) => i % 2 === 0)
        const consumed = model.addTokens(complete)
        // Preserve the exact unconsumed suffix, including separators and partial input.
        value = parts.slice(consumed * 2).join('')
      }
    }
    if (box) box.scrollTop = 0
    scroll(0)
    model.setSearch(value)
  }
  useLayoutEffect(() => {
    if (!open) return
    const win = anchor.current!.ownerDocument.defaultView!
    const update = () => setWidth(win.innerWidth)
    update()
    win.addEventListener('resize', update)
    return () => win.removeEventListener('resize', update)
  }, [open])
  useLayoutEffect(() => {
    if (disabled && requestedOpen) setOpen(false)
    if (!open) model.activate(undefined)
  }, [disabled, requestedOpen, open, setOpen, model.activate])
  function choose(item: ListChoice) {
    if (model.blocked(item)) return
    model.toggle(item.value)
    if (props.tags && props.multiple) model.setSearch('')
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
  let i = start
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
          if (
            !open &&
            (e.key === 'ArrowDown' || e.key === 'ArrowUp') &&
            !e.nativeEvent.isComposing &&
            e.keyCode !== 229 &&
            !e.metaKey &&
            !e.ctrlKey
          ) {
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
        open={open}
        anchor={anchor}
        container={container}
        gap={gap}
        viewportPadding={viewportPadding}
        flipThreshold={flipThreshold}
        minWidth={minWidth}
        maxHeight={maxHeight}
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
                if ((e.nativeEvent as InputEvent).isComposing) model.setSearch(e.target.value)
                else search(e.target.value)
              }}
              onCompositionEnd={(e) => {
                if (props.tags) search(e.currentTarget.value)
              }}
              onKeyDown={keys}
            />
          )}
          {props.multiple && showBulk && <Checkbox label={t.selectAll} {...model.batch()} />}
          <div
            id={id}
            role="listbox"
            ref={attachBox}
            onScroll={virtualized ? (e) => scroll(e.currentTarget.scrollTop) : undefined}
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
                {virtualized && <div role="presentation" style={{ height: start * rowHeight }} />}
                {items.slice(start, end).map((item) => {
                  const checked = model.checked.has(item.value),
                    active = model.active === item
                  return (
                    <div
                      key={item.value}
                      id={id + '-' + i++}
                      style={
                        virtualized
                          ? {
                              height: rowHeight,
                              minHeight: rowHeight,
                              overflow: 'hidden',
                              whiteSpace: 'nowrap',
                              textOverflow: 'ellipsis',
                            }
                          : undefined
                      }
                      aria-setsize={virtualized ? options.length : undefined}
                      aria-posinset={virtualized ? i : undefined}
                      role="option"
                      aria-selected={checked}
                      aria-disabled={model.blocked(item)}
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
                {virtualized && (
                  <div role="presentation" style={{ height: (options.length - end) * rowHeight }} />
                )}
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
