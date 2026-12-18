// 重新计时
// 点击按钮显示通知。悬停可暂停，移开后继续计时。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [n, set] = useState(0)
  return (
    <P.Flex vertical>
      <P.Button onClick={() => set(n + 1)}>保存草稿</P.Button>
      {n > 0 && (
        <P.Toast resetKey={n} duration={3500}>
          已保存第 {n} 版
        </P.Toast>
      )}
    </P.Flex>
  )
}
