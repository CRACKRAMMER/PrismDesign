// 统计与更新
// 组合数字、更新时间和操作按钮。数据与请求由应用维护。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [time, set] = useState('')
  return (
    <P.Card>
      <P.Flex vertical>
        <span>已同步文件</span>
        <strong style={{ fontSize: 28 }}>1,248</strong>
        <span role="status">{time ? '上次检查 ' + time : '尚未检查'}</span>
        <P.Button onClick={() => set(new Date().toLocaleTimeString())}>检查更新</P.Button>
      </P.Flex>
    </P.Card>
  )
}
