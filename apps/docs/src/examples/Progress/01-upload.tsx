// 上传进度
// 每次点击增加 20%，完成后可以重置。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [n, set] = useState(40)
  return (
    <P.Flex vertical>
      <P.Progress style={{ width: '100%' }} value={n} max={100} aria-label="上传进度" />
      <P.Button onClick={() => set(n === 100 ? 0 : n + 20)}>
        {n === 100 ? '重置' : '继续上传'} · {n}%
      </P.Button>
    </P.Flex>
  )
}
