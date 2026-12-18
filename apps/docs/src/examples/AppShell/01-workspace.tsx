// 工作区布局
// 侧栏放目录，正文展示当前文档。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.AppShell sidebar={<strong>目录</strong>}>
      <P.Card>文档正文</P.Card>
    </P.AppShell>
  )
}
