// 自动测高与滚动锚点
// itemHeight 用于估算未挂载的行。滚动后展开一条消息或加载历史，稳定的 itemKey 帮助列表保持阅读位置。
import { useState } from 'react'
import { Button, Flex, VirtualList } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

const records = Array.from({ length: 500 }, (_, i) => i + 1)
export default function Example() {
  const [start, setStart] = useState(400)
  const [expanded, setExpanded] = useState<number>()
  return (
    <Flex vertical>
      <Button size="small" disabled={!start} onClick={() => setStart(start - 100)}>
        加载更早的消息
      </Button>
      <VirtualList
        measure
        itemHeight={40}
        height={210}
        items={records.slice(start)}
        aria-label="消息记录"
        itemKey={(id) => id}
        renderItem={(id) => (
          <div style={{ paddingBlock: 4 }}>
            <Button
              size="small"
              variant="text"
              aria-expanded={expanded === id}
              onClick={() => setExpanded(expanded === id ? undefined : id)}
            >
              消息 #{id} · {expanded === id ? '收起' : '查看详情'}
            </Button>
            {expanded === id && (
              <div>
                工作区已同步。{'调整窗口宽度时，这条记录也会重新测量高度。'.repeat(1 + (id % 3))}
              </div>
            )}
          </div>
        )}
      />
    </Flex>
  )
}
