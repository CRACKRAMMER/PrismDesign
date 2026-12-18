// 服务评价
// 点击星标更新分数，使用 max 设置上限。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [n, set] = useState(3)
  return (
    <div>
      <P.Rating max={5} value={n} onChange={set} />
      <output>{n} / 5</output>
    </div>
  )
}
