// 右键菜单
// 右键点击或聚焦后按 Shift + F10 打开，Esc 退出。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [value, set] = useState('')
  return (
    <>
      <P.Dropdown
        triggerMode="contextMenu"
        trigger="右键查看菜单"
        items={[
          { value: '收藏', label: '收藏' },
          { value: '归档', label: '归档' },
        ]}
        onChange={set}
      />
      <output>{value}</output>
    </>
  )
}
