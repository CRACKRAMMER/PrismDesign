// 日志查看与历史前插
// 搜索已加载的日志，复制匹配行。开启跟随后追加记录，向上阅读或暂停跟随时保留位置。
import { useState } from 'react'
import { VirtualList, Flex, Button, Input, Switch, Empty } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

const line = (id: number) => ({
  id,
  message: id % 7 === 0 ? '缓存未命中 · 正在重新编译' : '已读取模块',
})
export default function Example() {
  const [start, set] = useState(900)
  const [end, append] = useState(1000)
  const [query, search] = useState('')
  const [follow, toggle] = useState(false)
  const [feedback, report] = useState('')
  const rows = Array.from({ length: end - start }, (_, i) => line(start + i + 1)).filter((row) =>
    ('#' + row.id + ' ' + row.message).includes(query.trim()),
  )
  async function copy() {
    try {
      await navigator.clipboard.writeText(rows.map((row) => '#' + row.id + ' ' + row.message).join('\n'))
      report('已复制 ' + rows.length + ' 条记录')
    } catch {
      report('无法访问剪贴板，请选择文本复制')
    }
  }
  return (
    <Flex vertical>
      <Input
        type="search"
        aria-label="搜索日志"
        placeholder="搜索消息或编号"
        value={query}
        onChange={(e) => {
          search(e.target.value)
          report('')
        }}
      />
      <Flex wrap align="center">
        <Button
          size="small"
          disabled={!start}
          onClick={() => {
            set(start - 100)
            report('')
          }}
        >
          加载更早的记录
        </Button>
        <Button
          size="small"
          onClick={() => {
            append((n) => n + 10)
            report('')
          }}
        >
          追加 10 条
        </Button>
        <Switch label="跟随末尾" checked={follow} onChange={(e) => toggle(e.target.checked)} />
      </Flex>
      <VirtualList
        key={query.trim()}
        aria-label="构建日志"
        height={170}
        items={rows}
        followOutput={follow}
        empty={
          <Empty title="无匹配日志" action={<Button onClick={() => search('')}>清除筛选</Button>} />
        }
        itemHeight={(row) => (row.id % 7 === 0 ? 50 : 25)}
        itemKey={(row) => row.id}
        renderItem={({ id, message }) => (
          <div
            style={{
              fontFamily: 'monospace',
              lineHeight: '25px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            <span style={{ color: 'var(--pd-muted)' }}>#{id}</span> {message.split(' · ')[0]}
            {id % 7 === 0 && <div style={{ color: 'var(--pd-accent)' }}> 正在重新编译</div>}
          </div>
        )}
      />
      <Flex wrap align="center" justify="space-between">
        <output>{feedback || '匹配 ' + rows.length + ' 条'}</output>
        <Button size="small" disabled={!rows.length} onClick={copy}>
          复制结果
        </Button>
      </Flex>
    </Flex>
  )
}
