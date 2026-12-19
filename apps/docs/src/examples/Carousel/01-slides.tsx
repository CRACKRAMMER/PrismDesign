// 切换内容
// 可选自动轮播，悬停时暂停，键盘操作后手动继续。减少动效时只展示翻页按钮。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [autoPlay, toggle] = useState(false)
  return (
    <P.Flex vertical>
      <P.Switch label="自动轮播" checked={autoPlay} onChange={(e) => toggle(e.currentTarget.checked)} />
      <P.Carousel
        autoPlay={autoPlay}
        interval={5000}
        items={['第一章 · 起步', '第二章 · 组件', '第三章 · 发布'].map((x) => (
          <P.Card key={x}>{x}</P.Card>
        ))}
      />
    </P.Flex>
  )
}
