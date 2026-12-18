// 逐级选择
// 修改上级分类时同步清空下级选择。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const items = [
    {
      value: 'design',
      label: '设计',
      children: [
        { value: 'icon', label: '图标' },
        { value: 'logo', label: '标志' },
      ],
    },
    { value: 'code', label: '开发', children: [{ value: 'web', label: '网页' }] },
  ]
  const [v, set] = useState<string[]>([])
  return (
    <div>
      <P.Cascader items={items} onChange={set} />
      <output>{v.join(' / ')}</output>
    </div>
  )
}
