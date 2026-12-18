// 日志查看与历史前插
// 按条目指定行高。加载更早的记录时，使用稳定的行键保持首条可见记录的位置。
import { useState } from 'react'
import { VirtualList, Flex, Button } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

const lines = Array.from({ length: 1000 }, (_, i) => ({ id: i + 1, warning: i % 7 === 0 }))
export default function Example() {
  const [start, set] = useState(900)
  return (
    <Flex vertical>
      <Button size="small" disabled={!start} onClick={() => set(start - 100)}>
        加载更早的记录
      </Button>
      <VirtualList
        aria-label="构建日志"
        height={170}
        items={lines.slice(start)}
        itemHeight={(row) => (row.warning ? 50 : 25)}
        itemKey={(row) => row.id}
        renderItem={({ id, warning }) => (
          <div
            style={{
              fontFamily: 'monospace',
              lineHeight: '25px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            <span style={{ color: 'var(--pd-muted)' }}>#{id}</span>{' '}
            {warning ? '缓存未命中' : '已读取模块'}
            {warning && <div style={{ color: 'var(--pd-accent)' }}> 正在重新编译</div>}
          </div>
        )}
      />
    </Flex>
  )
}
