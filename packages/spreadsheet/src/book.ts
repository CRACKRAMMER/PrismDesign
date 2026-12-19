export type Format = 'csv' | 'tsv' | 'xlsx'
export type Cell = { text: string; kind?: 'number' | 'boolean' | 'locked' }
export type Sheet = { name: string; rows: Cell[][]; width: number }
export type Changes = ReadonlyMap<string, string>
export interface Book {
  sheets: Sheet[]
  save: (changes: Changes) => Promise<Blob>
}
export function letter(c: number): string {
  return (c >= 26 ? letter(Math.floor(c / 26) - 1) : '') + String.fromCharCode(65 + (c % 26))
}
export function coords(ref: string) {
  const m = /^([A-Z]{1,3})([1-9]\d*)$/i.exec(ref)
  if (!m) throw Error('无效的单元格地址')
  return [
    Number(m[2]) - 1,
    [...m[1].toUpperCase()].reduce((x, k) => 26 * x + k.charCodeAt(0) - 64, 0) - 1,
  ] as const
}
export function key(s: number, r: number, c: number) {
  return [s, r, c].join(':')
}
export function validate(cell: Cell | undefined, text: string) {
  if (cell?.kind === 'locked') return '受保护或复杂单元格只读'
  if (
    cell?.kind === 'number' &&
    (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(text) || !Number.isFinite(+text))
  )
    return '请输入有效数字'
  if (cell?.kind === 'boolean' && !/^(TRUE|FALSE)$/i.test(text)) return '请输入 TRUE 或 FALSE'
  if (text.length > 32767 || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(text))
    return '文本过长或含无效字符'
}
function limit(rows: number, cols: number) {
  if (rows > 100000 || cols > 256 || rows * cols > 2000000)
    throw Error('工作表超过 10 万行、256 列或 200 万格，无法编辑')
}
export async function readBook(src: Blob | Uint8Array | string, format: Format): Promise<Book> {
  const data =
    typeof src === 'string'
      ? new TextEncoder().encode(src)
      : src instanceof Blob
        ? new Uint8Array(await src.arrayBuffer())
        : src
  if (format === 'xlsx') return readXlsx(data)
  const text = new TextDecoder('utf-8', { fatal: true }).decode(data)
  const bom = data[0] === 239 && data[1] === 187 && data[2] === 191 ? '\ufeff' : ''
  const delimiter = format === 'csv' ? ',' : '\t'
  const { rows, width, fields, endings } = delimited(text, delimiter)
  return {
    sheets: [{ name: format.toUpperCase(), rows, width }],
    async save(changes) {
      const out = fields.map((row) => row.slice())
      for (const [id, text] of changes) {
        const [, r, c] = id.split(':').map(Number)
        const quote = out[r][c]?.startsWith('"') || text.includes(delimiter) || /["\r\n]/.test(text)
        out[r][c] = quote ? '"' + text.replaceAll('"', '""') + '"' : text
      }
      return new Blob([bom, out.map((row, i) => row.join(delimiter) + endings[i]).join('')], {
        type: format === 'csv' ? 'text/csv' : 'text/tab-separated-values',
      })
    },
  }
}
// Keep lexical fields and per-record terminators. Normalizing the entire file
// after a single edit would change quoted identifiers and mixed CRLF/LF files.
function delimited(input: string, delimiter: string) {
  const rows: Cell[][] = [],
    fields: string[][] = [],
    endings: string[] = []
  let width = 1,
    pos = 0
  while (true) {
    const row: Cell[] = [],
      raw: string[] = []
    for (;;) {
      width = Math.max(width, row.length + 1)
      limit(rows.length + 1, width)
      const start = pos
      const quoted = input[pos] === '"'
      if (quoted) {
        pos++
        for (;;) {
          const quote = input.indexOf('"', pos)
          if (quote < 0) throw Error('引号未闭合')
          pos = quote + 1
          if (input[pos] !== '"') break
          pos++
        }
        if (pos < input.length && input[pos] !== delimiter && input[pos] !== '\r' && input[pos] !== '\n')
          throw Error('请检查分隔符和引号')
      } else {
        while (
          pos < input.length &&
          input[pos] !== delimiter &&
          input[pos] !== '\r' &&
          input[pos] !== '\n'
        )
          pos++
      }
      const field = input.slice(start, pos)
      raw.push(field)
      row.push({ text: quoted ? field.slice(1, -1).replaceAll('""', '"') : field })
      if (input[pos] !== delimiter) break
      pos++
    }
    rows.push(row)
    fields.push(raw)
    const ending = input.startsWith('\r\n', pos) ? '\r\n' : (input[pos] ?? '')
    endings.push(ending)
    if (!ending) break
    pos += ending.length
    if (pos === input.length) break // A final line terminator adds no extra data row.
  }
  return { rows, width, fields, endings }
}
const all = (parent: Document | Element, tag: string) =>
  Array.from(parent.getElementsByTagNameNS('*', tag))
function xml(source: string) {
  const doc = new DOMParser().parseFromString(source, 'application/xml')
  if (doc.doctype || all(doc, 'parsererror').length) throw Error('工作簿结构无效')
  return doc
}
// Only replace edited values. Rebuilding from the visible grid would discard other workbook parts.
async function readXlsx(bytes: Uint8Array): Promise<Book> {
  const { default: Zip } = await import('jszip')
  const zip = await Zip.loadAsync(bytes)
  if (Object.keys(zip.files).some((path) => /vbaProject\.bin|_xmlsignatures/i.test(path)))
    throw Error('不支持宏或数字签名工作簿')
  async function part(path: string) {
    const file = zip.file(path)
    if (!file) throw Error('缺少工作簿文件 ' + path)
    return xml(await file.async('string'))
  }
  const wb = await part('xl/workbook.xml')
  const rels = all(await part('xl/_rels/workbook.xml.rels'), 'Relationship')
  const shared = zip.file('xl/sharedStrings.xml') ? all(await part('xl/sharedStrings.xml'), 'si') : []
  const sheets: Sheet[] = [],
    paths: string[] = []
  for (const sheet of all(wb, 'sheet')) {
    if (['hidden', 'veryHidden'].includes(sheet.getAttribute('state') || '')) continue
    const relation = Array.from(sheet.attributes).find((attr) => attr.localName === 'id')?.value
    const rel = rels.find((x) => x.getAttribute('Id') === relation)
    if (!rel?.getAttribute('Type')?.endsWith('/worksheet')) continue
    const path = new URL(rel.getAttribute('Target')!, 'https://local/xl/').pathname.slice(1)
    const doc = await part(path)
    const protectedSheet = !!all(doc, 'sheetProtection').length
    const rows: Cell[][] = []
    let width = 1
    const table = all(doc, 'sheetData')[0]
    if (!table) throw Error('缺少工作表数据')
    const lockedRanges = all(doc, 'mergeCell').map((m) => m.getAttribute('ref'))
    for (const node of all(table, 'c')) {
      const [r, c] = coords(node.getAttribute('r') || '')
      width = Math.max(width, c + 1)
      limit(r + 1, width)
      const t = node.getAttribute('t') || 'n'
      const v = all(node, 'v')[0]?.textContent ?? ''
      const string = t === 's' ? shared[Number(v)] : all(node, 'is')[0]
      if (t === 's' && (!/^\d+$/.test(v) || !string)) throw Error('工作表的共享文本引用无效')
      const formula = all(node, 'f')[0]
      if (formula?.hasAttribute('ref')) lockedRanges.push(formula.getAttribute('ref'))
      const text = string
        ? all(string, 't')
            .map((t) => t.textContent)
            .join('')
        : t === 'b'
          ? v === '1'
            ? 'TRUE'
            : 'FALSE'
          : v
      const locked =
        protectedSheet ||
        !!formula ||
        (!!string && (!!all(string, 'r').length || !!all(string, 'rPh').length)) ||
        node.hasAttribute('cm') ||
        node.hasAttribute('vm') ||
        !['s', 'inlineStr', 'n', 'b'].includes(t)
      ;(rows[r] ??= [])[c] = {
        text: formula ? '=' + formula.textContent + ' → ' + text : text,
        kind: locked ? 'locked' : t === 'b' ? 'boolean' : t === 'n' && v ? 'number' : undefined,
      }
    }
    // Array and shared formulas may store the actual formula only in
    // the first cell. Their cached results are read-only throughout.
    for (const range of lockedRanges) {
      if (!range) throw Error('单元格区域无效')
      const [start, end = start] = range.replaceAll('$', '').split(':')
      const [r, c] = coords(start),
        [y, x] = coords(end)
      if (y < r || x < c) throw Error('单元格区域无效')
      limit(y + 1, x + 1)
      width = Math.max(width, x + 1)
      for (let i = r; i <= y; i++)
        for (let j = c; j <= x; j++)
          (rows[i] ??= [])[j] = { text: rows[i]?.[j]?.text || '', kind: 'locked' }
    }
    limit(rows.length, width)
    const filled = Array.from({ length: Math.max(rows.length, 1) }, (_, r) => rows[r] ?? [])
    if (protectedSheet)
      for (const row of filled) for (let c = 0; c < width; c++) row[c] ??= { kind: 'locked', text: '' }
    sheets.push({ name: sheet.getAttribute('name') || 'Sheet', width, rows: filled })
    paths.push(path)
  }
  if (!sheets.length) throw Error('没有可见工作表')
  return {
    sheets,
    async save(changes) {
      const mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      if (!changes.size) return new Blob([bytes.slice()], { type: mimeType })
      const output = await Zip.loadAsync(bytes)
      const docs = new Map<number, { doc: Document; rows: Map<number, Element> }>()
      for (const [id, value] of changes) {
        const [s, r, c] = id.split(':').map(Number)
        if (!docs.has(s)) {
          const doc = await part(paths[s])
          const rows = new Map(
            all(all(doc, 'sheetData')[0], 'row').map((row) => [Number(row.getAttribute('r')) - 1, row]),
          )
          docs.set(s, { doc, rows })
        }
        const { doc, rows } = docs.get(s)!
        const make = (name: string) => doc.createElementNS(doc.documentElement.namespaceURI, name)
        const table = all(doc, 'sheetData')[0]
        let row = rows.get(r)
        if (!row) {
          row = make('row')
          row.setAttribute('r', String(r + 1))
          rows.set(r, row)
          table.insertBefore(
            row,
            all(table, 'row').find((item) => Number(item.getAttribute('r')) > r + 1) ?? null,
          )
        }
        const ref = letter(c) + (r + 1)
        let target = all(row, 'c').find((node) => node.getAttribute('r')?.toUpperCase() === ref)
        if (!target) {
          target = make('c')
          target.setAttribute('r', ref)
          row.insertBefore(
            target,
            all(row, 'c').find((n) => coords(n.getAttribute('r')!)[1] > c) ?? null,
          )
        }
        const cell = sheets[s].rows[r][c]
        const error = validate(cell, value)
        if (error) throw Error(error)
        for (const node of [...all(target, 'v'), ...all(target, 'is')]) node.remove()
        if (cell?.kind === 'number' || cell?.kind === 'boolean') {
          const v = make('v')
          v.textContent = cell.kind === 'boolean' ? (value.toUpperCase() === 'TRUE' ? '1' : '0') : value
          target.prepend(v)
        } else {
          target.setAttribute('t', 'inlineStr')
          const inline = make('is'),
            t = make('t')
          t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve')
          t.textContent = value
          inline.append(t)
          target.prepend(inline)
        }
      }
      for (const [s, { doc }] of docs) output.file(paths[s], new XMLSerializer().serializeToString(doc))
      return output.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        mimeType,
      })
    },
  }
}
