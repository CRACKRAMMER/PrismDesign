// 受控多选框
// 外部按钮和复选框共用一个状态，原生 change 事件提供最新的 checked。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [enabled, setEnabled] = useState(true)
  return (
    <P.Flex wrap align="center">
      <P.Checkbox label="允许下载" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
      <P.Button onClick={() => setEnabled(!enabled)}>{enabled ? '取消勾选' : '勾选'}</P.Button>
    </P.Flex>
  )
}
