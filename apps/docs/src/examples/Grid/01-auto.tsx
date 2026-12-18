// 响应式分栏
// 每列至少 220 px，空间不足时自动调整列数。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  return (
    <P.Grid columns="auto">
      {['工作区', '项目', '成员'].map((x) => (
        <P.Card key={x}>{x}</P.Card>
      ))}
    </P.Grid>
  )
}
