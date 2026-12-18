// 提及成员
// 输入 @ 后继续输入成员名，点击候选项补全。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return <P.Mentions users={['Alice', 'Alex', 'Lin']} />
}
