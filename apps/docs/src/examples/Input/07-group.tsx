// 组合操作
// 使用 endAdornment 连接输入框与按钮。回车和点击共用同一个提交逻辑。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [text, set] = useState('')
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        set(String(new FormData(e.currentTarget).get('q')))
      }}
    >
      <P.Input
        name="q"
        aria-label="查询内容"
        placeholder="查询内容"
        endAdornment={<P.Button type="submit">查询</P.Button>}
      />
      <output>{text}</output>
    </form>
  )
}
