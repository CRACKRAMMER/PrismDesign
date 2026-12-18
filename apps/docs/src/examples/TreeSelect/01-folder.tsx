// 选择文件夹
// 从分层选项中选择一个目录。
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
  const [v, set] = useState('icon')
  return <P.TreeSelect items={items} value={v} onChange={set} />
}
