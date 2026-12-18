// 提交与防重复点击
// 打开加载状态，提交按钮会显示进度并阻止重复点击。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [busy, setBusy] = useState(false)
  return (
    <P.Flex wrap align="center">
      <P.Button preset="primary" loading={busy} onClick={() => setBusy(true)}>
        {busy ? '提交中' : '提交'}
      </P.Button>
      <P.Switch label="加载中" checked={busy} onChange={(e) => setBusy(e.target.checked)} />
      <P.Button disabled>不可用</P.Button>
    </P.Flex>
  )
}
