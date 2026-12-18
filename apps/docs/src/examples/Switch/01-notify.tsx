// 通知设置
// 用 checked 控制开关并读取原生事件。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [on, set] = useState(true)
  return (
    <P.Flex vertical>
      <P.Switch label="开启提醒" checked={on} onChange={(e) => set(e.target.checked)} />
      <output>{on ? '接收通知' : '免打扰'}</output>
    </P.Flex>
  )
}
