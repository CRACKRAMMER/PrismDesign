// 展开目录
// 展开分支并选择文件，输出当前标识。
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
  return (
    <div>
      <P.Tree items={items} value={v} onChange={set} />
      <output>当前文件 · {v}</output>
    </div>
  )
}
