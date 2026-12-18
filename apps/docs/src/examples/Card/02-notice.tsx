// 可关闭通知
// 用 role="status" 提示进度。紧急警告可改用 role="alert"。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [visible, set] = useState(true)
  return visible ? (
    <P.Card role="status" onDismiss={() => set(false)}>
      导出完成，已保存 3 个文件。
    </P.Card>
  ) : (
    <P.Button onClick={() => set(true)}>再次显示通知</P.Button>
  )
}
