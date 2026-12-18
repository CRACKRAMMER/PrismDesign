// 底部面板
// 从底部展示一组操作，完成后由调用方收起。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [open, set] = useState(false)
  return (
    <>
      <P.Button onClick={() => set(true)}>打开底部面板</P.Button>
      <P.Dialog placement="bottom" open={open} onOpenChange={set} title="底部面板">
        <P.Button onClick={() => set(false)}>完成</P.Button>
      </P.Dialog>
    </>
  )
}
