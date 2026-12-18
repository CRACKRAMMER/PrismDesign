// 连接状态与徽标
// 状态变化时用文字配合颜色说明结果，数字徽标标明未读数量。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [online, set] = useState(true)
  return (
    <P.Flex align="center" wrap>
      <P.Switch label="连接" checked={online} onChange={(e) => set(e.currentTarget.checked)} />
      <P.Tag role="status" color={online ? 'success' : 'danger'}>
        {online ? '在线' : '离线'}
      </P.Tag>
      消息
      <P.Tag color="purple" variant="solid" aria-label="3 条未读消息">
        3
      </P.Tag>
    </P.Flex>
  )
}
