// 切换内容
// 通过前后按钮浏览卡片。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Carousel
      items={['第一章 · 起步', '第二章 · 组件', '第三章 · 发布'].map((x) => (
        <P.Card key={x}>{x}</P.Card>
      ))}
    />
  )
}
