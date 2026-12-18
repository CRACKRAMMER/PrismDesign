// 下拉刷新
// 从顶部向下拖动超过 75 px，或点击按钮。异步操作完成前忽略重复刷新。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [n, set] = useState(0)
  return (
    <P.ScrollArea
      style={{ maxHeight: 165 }}
      onRefresh={async () => {
        await new Promise((resolve) => setTimeout(resolve, 500))
        set((i) => i + 1)
      }}
    >
      <p role="status">已刷新 {n} 次</p>
      <P.List items={Array.from({ length: 8 }, (_, i) => '记录 ' + (i + 1))} />
    </P.ScrollArea>
  )
}
