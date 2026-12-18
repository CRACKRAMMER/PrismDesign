// 筛选无结果
// 说明列表为空的原因，并提供清除筛选条件的操作。
import { useState } from 'react'
import { Empty, Button } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [filtered, set] = useState(true)
  return filtered ? (
    <Empty
      title="没有匹配的文档"
      description="尝试放宽筛选条件。"
      action={<Button onClick={() => set(false)}>清除筛选</Button>}
    />
  ) : (
    <div>设计规范 · 入门指南</div>
  )
}
