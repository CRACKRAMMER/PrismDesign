// 月历
// 在固定月份中点选日期，选中值由外部管理。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [v, set] = useState('2026-12-18')
  return (
    <div>
      <P.Calendar month="2026-12" value={v} onChange={set} />
      <output>选中日期 · {v}</output>
    </div>
  )
}
