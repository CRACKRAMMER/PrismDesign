import { useState, useRef } from 'react'
import {
  DataGrid,
  TreeGrid,
  type RowId,
  type DataGridProps,
  type GridHandle,
} from '@crackrammer/prism-design-grid'
import '@crackrammer/prism-design-grid/styles.css'

const rows = Array.from({ length: 10000 }, (_, i) => ({ id: i + 1, amount: (i * 17) % 1000 }))
type Row = (typeof rows)[number]
const groups = Array.from({ length: 100 }, (_, i) => ({ id: -i - 1, amount: 0 }))
const childrenOf = ({ id }: Row) => (id < 0 ? rows.slice((-id - 1) * 100, -id * 100) : undefined)
const rowKey = ({ id }: Row) => id
export default function Example() {
  const grid = useRef<GridHandle>(null)
  const [tree, toggle] = useState(false)
  const [expanded, expand] = useState<Set<RowId>>(() => new Set(groups.map(rowKey)))
  const [values, save] = useState(new Map<number, number>())
  const amount = (row: Row) => String(values.get(row.id) ?? row.amount)
  const props: DataGridProps<Row> = {
    ref: grid,
    'aria-label': '库存清单',
    rows: tree ? groups : rows,
    rowKey,
    height: 340,
    columns: [
      {
        key: 'id',
        title: '编号',
        value: (row) => (row.id > 0 ? '物料 ' + row.id : '第 ' + -row.id + ' 组'),
      },
      {
        key: 'amount',
        title: '库存',
        value: amount,
        editable: (row) => row.id > 0,
        render: (row) => (row.id < 0 ? '100 项' : '数量 ' + amount(row)),
        validate: (text) => (/^\d{1,6}$/.test(text) ? undefined : '填 0–999999'),
        editLabel: (row) => '编辑数量 ' + row.id,
      },
    ],
    onEdit: (row, _, v) => save((prev) => new Map(prev).set(row.id, Number(v))),
  }
  return (
    <div style={{ width: '100%', minWidth: 0 }}>
      <label style={{ display: 'inline-flex', gap: 8, paddingBlock: 12 }}>
        <input
          type="checkbox"
          checked={tree}
          onChange={(e) => {
            if (grid.current?.commitEdit() !== false) toggle(e.target.checked)
          }}
        />
        树形分组
      </label>
      {tree ? (
        <TreeGrid {...props} childrenOf={childrenOf} expanded={expanded} onExpand={expand} />
      ) : (
        <DataGrid {...props} />
      )}
    </div>
  )
}
