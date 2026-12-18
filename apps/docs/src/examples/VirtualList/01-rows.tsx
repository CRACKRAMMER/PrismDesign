// 一万条记录
// 滚动时仅挂载视口内的条目和缓冲行。每行的实际高度应与 itemHeight 一致。
import { VirtualList } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

const items = Array.from({ length: 10000 }, (_, index) => index + 1)
export default function Example() {
  return (
    <VirtualList
      aria-label="文档目录"
      height={200}
      items={items}
      itemHeight={40}
      itemKey={(id) => id}
      renderItem={(id) => (
        <div style={{ lineHeight: '39px', borderBottom: '1px solid var(--pd-border)' }}>
          文档 {id.toLocaleString('zh-CN')}
        </div>
      )}
    />
  )
}
