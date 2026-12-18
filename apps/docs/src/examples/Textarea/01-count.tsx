// 字数提示
// 限制输入长度，并显示剩余字数。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [text, set] = useState('')
  return (
    <label>
      摘要
      <P.Textarea value={text} maxLength={80} rows={3} onChange={(e) => set(e.target.value)} />
      <output>还可输入 {80 - text.length} 字</output>
    </label>
  )
}
