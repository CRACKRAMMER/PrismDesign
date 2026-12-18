import { useState, useEffect } from 'react'
import * as P from '@crackrammer/prism-design-react'

export default function App() {
  const [admin, set] = useState(false),
    [page, setPage] = useState(1),
    [selected, select] = useState<string[]>([])
  const rows = ['Atlas', 'Orbit', 'Nova', 'Luna'].map((name, i) => ({ name, progress: (i + 1) * 22 }))
  return (
    <P.Flex vertical>
      <P.Menu
        orientation="horizontal"
        variant="solid"
        label="导航"
        items={[
          { label: '项目', value: 'projects' },
          ...(admin ? [{ label: '成员', value: 'people' }] : []),
        ]}
        onChange={(v) => setPage(v === 'people' ? 2 : 1)}
      />
      <P.Flex align="center" justify="space-between" wrap>
        <strong>显示管理操作</strong>
        <P.Switch aria-label="管理员" checked={admin} onChange={(e) => set(e.target.checked)} />
      </P.Flex>
      <P.Card>
        选中项目 <strong>{selected.length}</strong>
      </P.Card>
      <P.Table
        rows={rows.slice((page - 1) * 2, page * 2)}
        columns={[
          { key: 'name', title: '项目', sort: (a, b) => a.name.localeCompare(b.name) },
          { key: 'progress', title: '进度', render: (r) => <P.Progress value={r.progress} /> },
        ]}
        rowKey={(r) => r.name}
        selected={selected}
        onSelect={select}
      />
      <P.Pagination page={page} total={2} onChange={setPage} />
    </P.Flex>
  )
}
