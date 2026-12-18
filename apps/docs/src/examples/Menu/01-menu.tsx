// 横向导航
// 左右键跳过禁用项，Home 和 End 移动到首尾，回车确认。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [value, set] = useState('home')
  return (
    <P.Menu
      orientation="horizontal"
      keyboard
      label="工作区导航"
      value={value}
      onChange={set}
      items={[
        { value: 'home', label: '首页' },
        { value: 'files', label: '文件', disabled: true },
        { value: 'profile', label: '我的' },
      ]}
    />
  )
}
