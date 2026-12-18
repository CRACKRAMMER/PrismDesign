import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { styled, type Appearance, type Part } from './appearance'
import { InternalDialog } from './dialog'
import { InternalInput } from './input'
import { useMessages } from './locale'
import s from './ui.module.css'

export type CommandItem = {
  value: string
  label: string
  keywords?: readonly string[]
  shortcut?: string
  disabled?: boolean
}
type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: readonly CommandItem[]
  onSelect: (value: string) => void
  title?: ReactNode
  placeholder?: string
  empty?: ReactNode
  className?: string
}
export type CommandPaletteProps = Props & Appearance<'CommandPalette'>
function Palette({
  skin,
  open,
  onOpenChange,
  items,
  onSelect,
  title,
  placeholder,
  empty,
  className,
}: Props & Part) {
  const t = useMessages()
  const id = useId()
  const list = useRef<HTMLDivElement>(null)
  const [query, search] = useState('')
  const [current, highlight] = useState<string>()
  const term = query.trim().toLowerCase()
  const matches = items.filter((item) =>
    [item.label, item.value, ...(item.keywords ?? [])].some((word) => word.toLowerCase().includes(term)),
  )
  const enabled = matches.filter((item) => !item.disabled)
  const selected = enabled.find((item) => item.value === current) ?? enabled[0]
  const active = matches.indexOf(selected)
  useLayoutEffect(() => {
    if (!open) {
      search('')
      highlight(undefined)
      return
    }
    list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active, query])
  function choose(command?: CommandItem) {
    if (!command || command.disabled) return
    onOpenChange(false)
    onSelect(command.value)
  }
  return (
    <InternalDialog
      skin={skin}
      open={open}
      onOpenChange={onOpenChange}
      title={title ?? t.commands}
      className={className}
    >
      <InternalInput
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        aria-controls={id}
        ref={(el) => {
          el?.setAttribute('autofocus', '')
        }}
        aria-activedescendant={active < 0 ? undefined : id + '-' + active}
        aria-label={placeholder ?? t.searchCommands}
        placeholder={placeholder ?? t.searchCommands}
        autoComplete="off"
        value={query}
        onChange={(e) => {
          search(e.target.value)
          highlight(undefined)
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229 || e.altKey || e.metaKey || e.ctrlKey)
            return
          if (e.key === 'Enter') {
            e.preventDefault()
            if (!e.repeat) choose(selected)
            return
          }
          if (!enabled.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return
          e.preventDefault()
          const index = enabled.indexOf(selected) + (e.key === 'ArrowUp' ? -1 : 1)
          highlight(enabled[(index + enabled.length) % enabled.length].value)
        }}
      />
      <div
        id={id}
        ref={list}
        className={s.commands}
        role="listbox"
        aria-label={t.commands}
        data-slot="commands"
      >
        {matches.map((item, i) => (
          <div
            key={item.value}
            id={id + '-' + i}
            role="option"
            data-slot="command"
            aria-disabled={!!item.disabled}
            aria-selected={i === active}
            onPointerDown={(e) => {
              if (e.pointerType === 'mouse') e.preventDefault()
            }}
            onClick={() => choose(item)}
          >
            <span>{item.label}</span>
            {item.shortcut && <kbd>{item.shortcut}</kbd>}
          </div>
        ))}
      </div>
      {!matches.length && <p role="status">{empty ?? t.noCommands}</p>}
    </InternalDialog>
  )
}
export const CommandPalette = styled('CommandPalette', Palette)
