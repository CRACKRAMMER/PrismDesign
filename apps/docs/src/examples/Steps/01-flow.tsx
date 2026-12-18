// 发布流程
// 用从零开始的 current 指示当前步骤。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [n, set] = useState(0)
  return (
    <P.Flex vertical>
      <P.Steps items={['编辑', '校对', '发布']} current={n} />
      <P.Button onClick={() => set((n + 1) % 3)}>{n === 2 ? '重新开始' : '下一步'}</P.Button>
    </P.Flex>
  )
}
