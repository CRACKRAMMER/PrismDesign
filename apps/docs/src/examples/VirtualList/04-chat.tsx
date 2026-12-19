// 聊天记录
// 启用 measure 和 followOutput。停在底部时跟随新消息，向上阅读时保持位置。
import { useState } from 'react'
import { VirtualList, Button, Flex } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [rows, set] = useState(Array.from({ length: 30 }, (_, i) => i + 1))
  return (
    <Flex vertical>
      <VirtualList
        measure
        followOutput
        height={180}
        items={rows}
        itemHeight={44}
        itemKey={(id) => id}
        renderItem={(id) => (
          <div style={{ padding: 8 }}>
            消息 {id}
            {id % 3 === 0 && <div>这是一条多行消息。</div>}
          </div>
        )}
      />
      <Flex wrap>
        <Button onClick={() => set([rows[0] - 1, ...rows])}>加载历史</Button>
        <Button onClick={() => set([...rows, rows[rows.length - 1] + 1])}>收到新消息</Button>
      </Flex>
    </Flex>
  )
}
