// 无限加载文档流
// 在独立滚动区域内向下滚动，接近末尾时追加下一页，已有内容保持原位。没有更多数据时停止请求。
import { useState } from 'react'
import { InfiniteScroll, ScrollArea } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [count, set] = useState(5)
  return (
    <ScrollArea style={{ maxHeight: 224 }} tabIndex={0} aria-label="文档动态">
      <InfiniteScroll
        threshold={40}
        hasMore={count < 15}
        onLoad={async () => {
          await new Promise((resolve) => setTimeout(resolve, 400))
          set((n) => n + 5)
        }}
      >
        {Array.from({ length: count }, (_, i) => (
          <article key={i} style={{ padding: '10px 0', borderBottom: '1px solid var(--pd-border)' }}>
            <strong>文档更新 · {i + 1}</strong>
            <div style={{ color: 'var(--pd-muted)' }}>
              {['修订设计规范', '补充使用示例', '更新接入指南'][i % 3]}
            </div>
          </article>
        ))}
      </InfiniteScroll>
    </ScrollArea>
  )
}
