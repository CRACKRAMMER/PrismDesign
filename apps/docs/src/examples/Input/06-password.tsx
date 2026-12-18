// 密码显隐
// type="password" 内置显隐按钮，保留输入值、焦点和禁用状态。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [disabled, set] = useState(false)
  return (
    <P.Flex vertical>
      <P.Input type="password" aria-label="密码" placeholder="输入密码" disabled={disabled} />
      <P.Checkbox label="禁用密码框" checked={disabled} onChange={(e) => set(e.target.checked)} />
    </P.Flex>
  )
}
