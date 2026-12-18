// 排序与勾选
// 点击数量列标题排序，行标识用于保留勾选状态。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const rows = [
    { name: '草稿', count: 7 },
    { name: '归档', count: 2 },
  ]
  const [v, set] = useState<string[]>([])
  return (
    <P.Table
      variant="striped"
      rows={rows}
      rowKey={(r) => r.name}
      selected={v}
      onSelect={set}
      columns={[
        { key: 'name', title: '项目' },
        { key: 'count', title: '数量', sort: (a, b) => a.count - b.count },
      ]}
    />
  )
}
