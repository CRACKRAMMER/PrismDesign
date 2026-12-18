// 筛选设置
// 搜索词由页面管理，清空后恢复完整列表。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [query, set] = useState('')
  const items = ['通知声音', '消息预览', '桌面通知'].filter((x) => x.includes(query.trim()))
  return (
    <P.Flex vertical>
      <P.Input
        type="search"
        aria-label="搜索设置"
        placeholder="搜索设置"
        clearable
        value={query}
        onChange={(e) => set(e.currentTarget.value)}
      />
      {items.length ? <P.List items={items} /> : <P.Empty title="没有匹配的设置" />}
    </P.Flex>
  )
}
