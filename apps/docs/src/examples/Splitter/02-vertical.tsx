// 上下分栏
// 通过 value 和 onChange 控制第一栏高度百分比。可用上下方向键调整，按 Home 或 End 跳至边界。
import { useState } from 'react'
import { Splitter } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [size, set] = useState(60)
  return (
    <Splitter
      value={size}
      onChange={set}
      orientation="vertical"
      min={25}
      max={75}
      label="编辑区高度"
      style={{ height: 216 }}
    >
      <div>
        <strong>编辑区 · {size}%</strong>
        <pre>const version = 1</pre>
      </div>
      <div>
        <strong>输出</strong>
        <p>编译完成</p>
      </div>
    </Splitter>
  )
}
