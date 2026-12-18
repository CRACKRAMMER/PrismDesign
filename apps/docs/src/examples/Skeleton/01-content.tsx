// 内容占位
// 用 loading 在骨架与真实内容之间切换。启用 active 后，动效会尊重减少动态效果的偏好。
import { useState } from 'react'
import { Skeleton, Flex, Button } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [loading, set] = useState(true)
  return (
    <Flex vertical>
      <Skeleton loading={loading} active avatar rows={3} widths={['40%', '100%', '72%']}>
        <div>
          <strong>设计周报</strong>
          <p>本周更新了布局与数据展示组件。</p>
        </div>
      </Skeleton>
      <Button onClick={() => set(!loading)}>{loading ? '显示内容' : '重新加载'}</Button>
    </Flex>
  )
}
