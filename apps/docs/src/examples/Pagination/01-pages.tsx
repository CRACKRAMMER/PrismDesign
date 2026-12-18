// 切换页码
// 用受控页码同步预览内容。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [page, set] = useState(1)
  return (
    <div>
      <p>
        第 {page} 页 · 记录 {page * 10 - 9} – {page * 10}
      </p>
      <P.Pagination page={page} total={5} onChange={set} />
    </div>
  )
}
