// 发布流程
// current 从零开始，校对失败时用 status 标出错误，重试后继续。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [n, set] = useState(0)
  const [failed, fail] = useState(false)
  return (
    <P.Flex vertical>
      <P.Steps items={['编辑', '校对', '发布']} current={n} status={failed ? 'error' : 'process'} />
      <P.Button onClick={() => (failed ? fail(false) : set((n + 1) % 3))}>
        {failed ? '重试' : n === 2 ? '重新开始' : '下一步'}
      </P.Button>
      {n === 1 && !failed && <P.Button onClick={() => fail(true)}>模拟校对失败</P.Button>}
    </P.Flex>
  )
}
