import {
  useLayoutEffect,
  useRef,
  useState,
  useId,
  useImperativeHandle,
  useMemo,
  type ReactNode,
  type Ref,
  type ComponentProps,
} from 'react'
export type RowId = string | number
export interface GridColumn<T> {
  key: string
  title: string
  width?: number
  value: (row: T) => string
  render?: (row: T) => ReactNode
  editable?: boolean | ((row: T) => boolean)
  validate?: (text: string, row: T) => string | undefined
  editLabel?: (row: T) => string
}
export interface GridHandle {
  focusCell: (id: RowId, column: number) => void
  /** Commit the current editor or refocus an invalid draft and return false. */
  commitEdit: () => boolean
}
export type DataGridProps<T> = Omit<ComponentProps<'div'>, 'ref' | 'children' | 'onSelect'> & {
  ref?: Ref<GridHandle>
  rows: readonly T[]
  rowKey: (row: T) => RowId
  columns: readonly GridColumn<T>[]
  height?: number
  rowHeight?: number
  onEdit?: (row: T, key: string, value: string) => void
  onSelect?: (row: T, column: number, extend: boolean) => void
  isSelected?: (row: T, column: number) => boolean
}
export type TreeGridProps<T> = DataGridProps<T> & {
  childrenOf: (row: T) => readonly T[] | undefined
  expanded: ReadonlySet<RowId>
  onExpand: (keys: Set<RowId>) => void
}
type Cell = { id: RowId; column: number }
type Entry<T> = { row: T; id: RowId; level: number; branch: boolean; parent?: RowId }
export function DataGrid<T>(props: DataGridProps<T>) {
  return <Grid {...props} />
}
export function TreeGrid<T>(props: TreeGridProps<T>) {
  return <Grid {...props} />
}
function Grid<T>({
  ref,
  rows,
  columns,
  rowKey,
  height = 344,
  rowHeight = 44,
  onEdit,
  childrenOf,
  expanded,
  onExpand,
  onSelect,
  isSelected,
  style,
  ...dom
}: DataGridProps<T> & Partial<TreeGridProps<T>>) {
  const items = useMemo(() => {
    const list: Entry<T>[] = []
    const seen = new Set<RowId>()
    function walk(values: readonly T[], level: number, parent?: RowId) {
      for (const row of values) {
        const id = rowKey(row)
        if (seen.has(id)) throw new Error('Duplicate grid key: ' + id)
        seen.add(id)
        const children = childrenOf?.(row)
        list.push({ row, id, level, parent, branch: !!children?.length })
        if (children?.length && expanded?.has(id)) walk(children, level + 1, id)
      }
    }
    walk(rows, 1)
    return list
  }, [rows, rowKey, childrenOf, expanded])
  const root = useRef<HTMLDivElement>(null)
  const [top, scroll] = useState(0)
  const [cell, setCell] = useState<Cell>()
  const [draft, edit] = useState<Cell & { text: string; key: string }>()
  const errorId = useId()
  const requestFocus = useRef(false)
  const closing = useRef(false)
  const rh = Math.max(32, rowHeight),
    h = Math.max(rh * 2, height),
    count = Math.max(1, Math.floor(h / rh) - 1)
  const indices = useMemo(() => new Map(items.map((it, i) => [it.id, i])), [items])
  const active = cell ? (indices.get(cell.id) ?? 0) : 0
  const col = Math.min(cell?.column ?? 0, columns.length - 1)
  const start = Math.max(0, Math.min(items.length - count, Math.floor(top / rh)) - 3)
  const visible = new Set(
    Array.from({ length: Math.min(items.length - start, count + 8) }, (_, i) => start + i),
  )
  if (items.length) visible.add(active)
  if (draft && indices.has(draft.id)) visible.add(indices.get(draft.id)!)
  function writable(row: T, column: GridColumn<T>) {
    return !!onEdit && (typeof column.editable === 'function' ? column.editable(row) : !!column.editable)
  }
  const draftIndex = draft ? indices.get(draft.id) : undefined
  const editing = draftIndex === undefined ? undefined : items[draftIndex]
  const field = draft && columns[draft.column]
  const validEditor = editing && field && field.key === draft?.key && writable(editing.row, field)
  const error = validEditor && draft ? field.validate?.(draft.text, editing.row) : undefined
  function finish(commit: boolean, refocus = true) {
    if (!draft || !editing || !field || !validEditor || closing.current) return true
    if (commit && error) {
      if (refocus) root.current?.querySelector<HTMLElement>('[data-grid-editor]')?.focus()
      return false
    }
    closing.current = true
    if (commit && draft.text !== field.value(editing.row)) onEdit?.(editing.row, draft.key, draft.text)
    edit(undefined)
    if (refocus) move(draftIndex!, draft.column)
    return true
  }
  useLayoutEffect(() => {
    if (draft && !validEditor) edit(undefined)
    if (!requestFocus.current) return
    requestFocus.current = false
    const el = root.current!
    const target = el.querySelector<HTMLElement>(
      '[data-index="' + active + '"] [data-col="' + col + '"]',
    )
    if (!target) return
    if (active * rh < el.scrollTop) el.scrollTop = active * rh
    else if ((active + 2) * rh > el.scrollTop + el.clientHeight)
      el.scrollTop = (active + 2) * rh - el.clientHeight
    if (target.offsetLeft < el.scrollLeft) el.scrollLeft = target.offsetLeft
    else if (target.offsetLeft + target.offsetWidth > el.scrollLeft + el.clientWidth)
      el.scrollLeft = target.offsetLeft + target.offsetWidth - el.clientWidth
    const input = target.querySelector<HTMLInputElement | HTMLTextAreaElement>('[data-grid-editor]')
    ;(input ?? target).focus({ preventScroll: true })
    input?.select()
  })
  function move(i: number, c: number, extend = false) {
    if (error && !closing.current) {
      finish(true)
      return
    }
    const entry = items[Math.max(0, Math.min(items.length - 1, i))]
    if (!entry || !columns.length) return
    const column = Math.max(0, Math.min(columns.length - 1, c))
    requestFocus.current = true
    setCell({ id: entry.id, column })
    onSelect?.(entry.row, column, extend)
  }
  useImperativeHandle(ref, () => ({
    commitEdit: () => finish(true),
    focusCell(id, c) {
      const i = indices.get(id)
      if (i === undefined) return
      if (error) finish(true)
      else if (finish(true, false)) move(i, c)
    },
  }))
  const tracks = columns
    .map((c) => (c.width ? Math.max(64, c.width) + 'px' : 'minmax(110px,1fr)'))
    .join(' ')
  const width = columns.reduce((sum, c) => sum + (c.width ? Math.max(64, c.width) : 110), 0)
  const layout = { gridTemplateColumns: tracks, height: rh, minWidth: width }
  return (
    <div
      {...dom}
      data-pd-component={childrenOf ? 'TreeGrid' : 'DataGrid'}
      role={childrenOf ? 'treegrid' : 'grid'}
      aria-colcount={columns.length}
      aria-rowcount={items.length + 1}
      ref={root}
      style={{ height: h, ...style }}
      onScroll={(e) => {
        scroll(e.currentTarget.scrollTop)
        dom.onScroll?.(e)
      }}
    >
      <div role="row" aria-rowindex={1} style={layout}>
        {columns.map((c) => (
          <div role="columnheader" key={c.key}>
            {c.title}
          </div>
        ))}
      </div>
      <div style={{ height: items.length * rh, position: 'relative', minWidth: width }} role="rowgroup">
        {[...visible]
          .sort((a, b) => a - b)
          .map((i) => {
            const { row, id, level, parent, branch } = items[i]
            const open = !!expanded?.has(id)
            function toggle() {
              if (!finish(true)) return
              const next = new Set(expanded)
              if (open) next.delete(id)
              else next.add(id)
              onExpand?.(next)
              move(i, 0)
            }
            return (
              <div
                key={typeof id + ':' + id}
                role="row"
                data-row-id={id}
                data-index={i}
                aria-rowindex={i + 2}
                aria-level={childrenOf ? level : undefined}
                aria-expanded={branch ? open : undefined}
                style={{ ...layout, top: i * rh }}
              >
                {columns.map((c, j) => {
                  const tree = branch && j === 0
                  const editable = !tree && writable(row, c)
                  const current = editable && draft?.id === id && draft.key === c.key ? draft : null
                  const Editor = current && /[\n\r]/.test(c.value(row)) ? 'textarea' : 'input'
                  function begin() {
                    if (tree) toggle()
                    else if (editable && finish(true)) {
                      closing.current = false
                      move(i, j)
                      edit({ id, column: j, key: c.key, text: c.value(row) })
                    }
                  }
                  return (
                    <div
                      role="gridcell"
                      data-col={j}
                      key={c.key}
                      aria-colindex={j + 1}
                      aria-readonly={!editable}
                      aria-selected={isSelected?.(row, j)}
                      tabIndex={!current && i === active && j === col ? 0 : -1}
                      style={
                        childrenOf && !j ? { paddingInlineStart: 10 + (level - 1) * 16 } : undefined
                      }
                      onClick={(e) => {
                        if (
                          current ||
                          (e.target as HTMLElement).closest(
                            'button,a,input,select,textarea,[contenteditable]',
                          )
                        )
                          return
                        if (tree) toggle()
                        else if (!isSelected && editable) begin()
                        else move(i, j, e.shiftKey)
                      }}
                      onDoubleClick={(e) => {
                        if (
                          (e.target as HTMLElement).closest(
                            'button,a,input,select,textarea,[contenteditable]',
                          )
                        )
                          return
                        if (!current && !tree && isSelected) begin()
                      }}
                      onKeyDown={(e) => {
                        if (e.nativeEvent.isComposing || e.target !== e.currentTarget) return
                        const delta = (
                          {
                            ArrowUp: -1,
                            ArrowDown: 1,
                            Home: -items.length,
                            End: items.length,
                            PageUp: -count,
                            PageDown: count,
                          } as Record<string, number>
                        )[e.key]
                        if (typeof delta === 'number') move(i + delta, j, e.shiftKey)
                        else if (['Enter', 'F2', ' '].includes(e.key)) begin()
                        else if (e.key === 'ArrowRight' && tree && !open) toggle()
                        else if (e.key === 'ArrowLeft' && tree && open) toggle()
                        else if (e.key === 'ArrowLeft' && j === 0 && parent !== undefined)
                          move(indices.get(parent)!, 0)
                        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
                          move(i, j + (e.key === 'ArrowRight' ? 1 : -1), e.shiftKey)
                        else return
                        e.preventDefault()
                      }}
                    >
                      {current ? (
                        <>
                          <Editor
                            data-grid-editor=""
                            aria-label={c.editLabel?.(row) ?? c.title}
                            value={current.text}
                            aria-invalid={!!error}
                            aria-describedby={error ? errorId : undefined}
                            title={error}
                            onChange={(e) => edit({ ...current, text: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.nativeEvent.isComposing || (e.key === 'Enter' && e.shiftKey)) return
                              if (e.key === 'Enter' || e.key === 'Escape') {
                                e.stopPropagation()
                                e.preventDefault()
                                finish(e.key === 'Enter')
                              }
                            }}
                            onBlur={() => {
                              finish(true, false)
                            }}
                          />
                          {error && (
                            <span id={errorId} role="alert">
                              {error}
                            </span>
                          )}
                        </>
                      ) : (
                        <span>
                          {tree ? (open ? '▾ ' : '▸ ') : null}
                          {c.render ? c.render(row) : c.value(row)}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })}
      </div>
    </div>
  )
}
