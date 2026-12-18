// 分配成员
// 点击成员，在可选和已选两列之间移动。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [v, set] = useState(['he'])
  return (
    <P.Transfer
      items={[
        { label: '林夏', value: 'lin' },
        { label: '何雨', value: 'he' },
        { label: '李安', value: 'li' },
      ]}
      value={v}
      onChange={set}
    />
  )
}
