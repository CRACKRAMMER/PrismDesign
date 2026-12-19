// 服务评价
// 点击或拖到星标后松开，方向键逐星调整，Home 和 End 直达两端。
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
