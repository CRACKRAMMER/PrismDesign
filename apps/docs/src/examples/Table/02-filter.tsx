// 筛选、分页与展开行
// 按区域筛选或按数量排序时回到第一页。勾选结果按行键保存。横向滚动时首列固定。
import { useState } from 'react'
import { Table } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [selected, set] = useState<string[]>([])
  const rows = Array.from({ length: 12 }, (_, i) => ({
    id: String(i + 1),
    region: i % 2 ? '华北' : '华东',
    amount: (i * 17) % 25,
  }))
  return (
    <Table
      rows={rows}
      rowKey={(row) => row.id}
      selected={selected}
      onSelect={set}
      pagination={{ pageSize: 3 }}
      stickyHeader
      style={{ maxHeight: 300 }}
      expandedRowRender={(r) => '单号 ' + r.id + '，共 ' + r.amount + ' 件'}
      columns={[
        { key: 'id', title: '单号', fixed: 'start', width: 70 },
        {
          key: 'region',
          title: '区域',
          filters: ['华东', '华北'].map((value) => ({ label: value, value })),
        },
        { key: 'amount', title: '件数', sort: (a, b) => a.amount - b.amount },
      ]}
    />
  )
}
