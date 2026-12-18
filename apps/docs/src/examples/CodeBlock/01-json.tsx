// 格式化 JSON
// 使用 JSON.stringify 缩进对象，按纯文本显示。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const data = { id: 12, active: true }
  return <P.CodeBlock>{JSON.stringify(data, null, 2)}</P.CodeBlock>
}
