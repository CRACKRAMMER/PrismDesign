// 手动加载与重试
// 关闭 auto 后仅在点击时请求。首次请求模拟失败，重试成功后停止加载，失败不会丢失已读内容。
import { useRef, useState } from 'react'
import { InfiniteScroll } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [done, set] = useState(false)
  const first = useRef(true)
  return (
    <InfiniteScroll
      auto={false}
      hasMore={!done}
      onLoad={async () => {
        await new Promise((resolve) => setTimeout(resolve, 400))
        if (first.current) {
          first.current = false
          throw Error('网络中断')
        }
        set(true)
      }}
    >
      <strong>项目概览</strong>
      {done && <strong>变更记录</strong>}
    </InfiniteScroll>
  )
}
