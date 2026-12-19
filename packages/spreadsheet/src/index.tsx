import parser from 'papaparse'
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react'
import { DataGrid, type GridHandle } from '@crackrammer/prism-design-grid'
import { readBook, key, letter, coords, validate, type Book, type Changes, type Format } from './book'
export type { Format as SpreadsheetFormat }
export type SpreadsheetDraft = Array<[string, string]>
export interface SpreadsheetHandle {
  exportFile: () => Promise<Blob>
}
export interface SpreadsheetProps {
  ref?: Ref<SpreadsheetHandle>
  src: Blob | Uint8Array | string
  format: Format
  height?: number
  className?: string
  readOnly?: boolean
  onExport?: (file: Blob) => void
  initialDraft?: SpreadsheetDraft
  onChange?: (dirty: boolean, draft: SpreadsheetDraft) => void
}
const rowKey = (r: number) => r
type Point = { r: number; c: number }
const origin = { r: 0, c: 0 }
function message(error: unknown) {
  return error instanceof Error ? error.message : '无法打开文件'
}
export function Spreadsheet(props: SpreadsheetProps) {
  const { src, format } = props
  const [result, set] = useState<{ src: typeof src; format: Format; book?: Book; error?: string }>()
  useEffect(() => {
    let live = true
    set(undefined)
    readBook(src, format)
      .then((book) => {
        for (const [id, value] of props.initialDraft ?? []) {
          const [s, r, c] = id.split(':').map(Number)
          const sheet = book.sheets[s]
          if (
            !sheet?.rows[r] ||
            c < 0 ||
            !Number.isInteger(c) ||
            c >= sheet.width ||
            key(s, r, c) !== id ||
            typeof value !== 'string' ||
            validate(sheet.rows[r][c], value)
          )
            throw Error('无法恢复表格草稿')
        }
        if (live) set({ src, format, book })
      })
      .catch((err) => {
        if (live) set({ src, format, error: message(err) })
      })
    return () => {
      live = false
    }
  }, [src, format])
  if (!result || result.src !== src || result.format !== format)
    return <div role="status">正在读取表格…</div>
  if (!result.book) return <div role="alert">{result.error}</div>
  return <Workbook {...props} book={result.book} />
}
function Workbook({
  ref,
  book,
  initialDraft,
  format,
  readOnly = false,
  height = 360,
  onExport,
  onChange,
  className,
}: SpreadsheetProps & { book: Book }) {
  const grid = useRef<GridHandle>(null)
  const [index, show] = useState(0)
  const sheet = book.sheets[index]
  const rows = useMemo(() => sheet.rows.map((_, i) => i), [sheet])
  const [anchor, start] = useState(origin),
    [end, select] = useState(origin)
  const [address, jump] = useState('A1')
  const [warning, warn] = useState('')
  const [past, undo] = useState<Changes[]>(() =>
      initialDraft?.length ? [new Map(), new Map(initialDraft)] : [new Map()],
    ),
    [future, redo] = useState<Changes[]>([])
  const changes = past.at(-1)!
  // Host save commands may fire before React renders the edit committed by
  // the grid, e.g. Ctrl+S from the active editor.
  const snapshot = useRef(changes)
  const [exporting, setExporting] = useState(false)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const top = Math.min(anchor.r, end.r),
    left = Math.min(anchor.c, end.c)
  const bottom = Math.max(anchor.r, end.r),
    right = Math.max(anchor.c, end.c)
  const text = (r: number, c: number) => changes.get(key(index, r, c)) ?? sheet.rows[r][c]?.text ?? ''
  function commit(block: string[][], row: number, col: number) {
    if (readOnly) return
    const next = new Map(changes)
    for (const [y, line] of block.entries())
      for (const [x, value] of line.entries()) {
        const r = row + y,
          c = col + x
        if (r >= rows.length || c >= sheet.width) {
          warn('粘贴范围超出工作表')
          return
        }
        const cell = sheet.rows[r][c],
          id = key(index, r, c)
        const error = validate(cell, value)
        if (error) {
          warn(letter(c) + (r + 1) + ' · ' + error)
          return
        }
        if ((cell?.text ?? '') === value) next.delete(id)
        else next.set(id, value)
      }
    snapshot.current = next
    undo([...past.slice(-50), next])
    redo([])
    onChange?.(next.size > 0, [...next])
    warn('')
  }
  function history(back: boolean) {
    if (readOnly || grid.current?.commitEdit() === false) return
    const next = back ? past.slice(0, -1) : [...past, future.at(-1)!]
    redo(back ? [...future, changes] : future.slice(0, -1))
    snapshot.current = next.at(-1)!
    undo(next)
    onChange?.(!!next.at(-1)?.size, [...next.at(-1)!])
  }
  async function exportFile() {
    if (grid.current?.commitEdit() === false) throw Error('请先修正单元格内容，再导出')
    return book.save(snapshot.current)
  }
  useImperativeHandle(ref, () => ({ exportFile }))
  return (
    <section data-pd-component="Spreadsheet" className={className}>
      <div data-tools="">
        <input
          aria-label="单元格地址"
          size={6}
          value={address}
          onChange={(e) => jump(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
            e.preventDefault()
            try {
              const [r, c] = coords(address)
              if (r < rows.length && c < sheet.width) {
                grid.current?.focusCell(r, c)
                return
              }
            } catch {}
            warn('地址不在当前工作表内')
          }}
        />
        {!readOnly && (
          <>
            <button type="button" disabled={past.length === 1} onClick={() => history(true)}>
              撤销
            </button>
            <button type="button" disabled={!future.length} onClick={() => history(false)}>
              重做
            </button>
            {onExport && (
              <button
                type="button"
                disabled={exporting}
                onClick={async () => {
                  setExporting(true)
                  try {
                    const blob = await exportFile()
                    if (mounted.current) await onExport(blob)
                  } catch (e) {
                    if (mounted.current) warn(message(e))
                  } finally {
                    if (mounted.current) setExporting(false)
                  }
                }}
              >
                导出 {format.toUpperCase()}
              </button>
            )}
          </>
        )}
        <span data-position="">
          {letter(end.c)}
          {end.r + 1} · {text(end.r, end.c) || '空白'}
        </span>
      </div>
      {warning && (
        <span data-info="" role="alert">
          {warning}
        </span>
      )}
      <DataGrid<number>
        key={index}
        ref={grid}
        aria-label={sheet.name}
        height={height}
        rowHeight={38}
        rows={rows}
        rowKey={rowKey}
        columns={Array.from({ length: sheet.width }, (_, c) => ({
          key: String(c),
          title: letter(c),
          width: 152,
          value: (r) => text(r, c),
          render: (r) => (
            <>
              {c === 0 && <small>{r + 1}</small>}
              {text(r, c)}
            </>
          ),
          editable: (r) => sheet.rows[r][c]?.kind !== 'locked',
          validate: (v, r) => validate(sheet.rows[r][c], v),
          editLabel: (r) => '编辑 ' + letter(c) + (r + 1),
        }))}
        onEdit={readOnly ? undefined : (r, c, v) => commit([[v]], r, Number(c))}
        isSelected={(r, c) => r >= top && r <= bottom && c >= left && c <= right}
        onSelect={(r, c, extend) => {
          if (!extend) start({ r, c })
          select({ r, c })
          jump(letter(c) + (r + 1))
          warn('')
        }}
        onCopy={(e) => {
          if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
          e.preventDefault()
          const quote = (v: string) => (/[\n\t\r"]/.test(v) ? '"' + v.replaceAll('"', '""') + '"' : v)
          e.clipboardData.setData(
            'text/plain',
            Array.from({ length: bottom - top + 1 }, (_, y) =>
              Array.from({ length: right - left + 1 }, (_, x) => quote(text(top + y, left + x))).join(
                '\t',
              ),
            ).join('\n'),
          )
        }}
        onPaste={(e) => {
          if (
            readOnly ||
            e.target instanceof HTMLInputElement ||
            e.target instanceof HTMLTextAreaElement
          )
            return
          const raw = e.clipboardData.getData('text/plain')
          if (!raw) return
          e.preventDefault()
          const block = parser.parse<string[]>(raw.replace(/\r?\n$/, ''), { delimiter: '\t' })
          if (block.errors.length) warn('请检查粘贴内容的引号')
          else commit(block.data, top, left)
        }}
      />
      {book.sheets.length > 1 && (
        <div data-tools="" aria-label="工作表">
          {book.sheets.map(({ name }, i) => (
            <button
              type="button"
              key={name}
              aria-pressed={index === i}
              onClick={() => {
                if (i !== index && grid.current?.commitEdit() !== false) {
                  show(i)
                  start(origin)
                  select(origin)
                  jump('A1')
                  warn('')
                }
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <span data-info="">
        {readOnly ? '只读' : '双击或按 Enter 编辑，按住 Shift 扩选'}
        {format === 'xlsx' ? '。显示原始值，公式与合并单元格只读，缓存结果可能过期。' : ''}
      </span>
    </section>
  )
}
