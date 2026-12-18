// 侧边抽屉
// 通过 placement 选择左右方向，本例允许向右滑动关闭。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [open, set] = useState(false)
  return (
    <>
      <P.Button onClick={() => set(true)}>打开侧边抽屉</P.Button>
      <P.Dialog placement="right" swipeToClose open={open} onOpenChange={set} title="侧边抽屉">
        <P.Switch label="接收每周报告" />
      </P.Dialog>
    </>
  )
}
