// 按页追加到虚拟列表
// 将加载入口放在列表底部。InfiniteScroll 决定何时请求，VirtualList 控制页面实际挂载的行数。
import { useState } from 'react'
import { VirtualList, InfiniteScroll } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [items, set] = useState(() => Array.from({ length: 30 }, (_, i) => i + 1))
  return (
    <VirtualList
      aria-label="归档记录"
      height={200}
      items={items}
      itemKey={(n) => n}
      itemHeight={36}
      renderItem={(n) => <div style={{ lineHeight: '36px' }}>归档记录 · {n}</div>}
      footer={
        <InfiniteScroll
          hasMore={items.length < 90}
          onLoad={async () => {
            await new Promise((resolve) => setTimeout(resolve, 350))
            set((prev) => prev.concat(Array.from({ length: 30 }, (_, i) => prev.length + i + 1)))
          }}
        />
      }
    />
  )
}
