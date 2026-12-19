// 提及成员
// 输入 @ 后继续输入成员名，用上下键选择，回车补全，Esc 关闭候选列表。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return <P.Mentions users={['Alice', 'Alex', 'Lin']} />
}
