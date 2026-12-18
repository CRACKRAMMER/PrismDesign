// 调整音量
// 通过 step 控制每次按方向键的变化量。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [n, set] = useState(60)
  return (
    <label>
      音量 · {n}%
      <P.Slider min={0} max={100} step={5} value={n} onChange={(e) => set(e.target.valueAsNumber)} />
    </label>
  )
}
