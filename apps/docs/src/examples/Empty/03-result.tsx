// 操作结果
// 用自定义图标、标题和后续操作说明结果。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [done, set] = useState(true)
  return done ? (
    <P.Empty
      icon={<P.Tag color="success">完成</P.Tag>}
      title="邀请已发送"
      description="成员接受邀请后会出现在这里。"
      action={<P.Button onClick={() => set(false)}>查看成员</P.Button>}
    />
  ) : (
    <P.List items={['林晓', '李安']} />
  )
}
