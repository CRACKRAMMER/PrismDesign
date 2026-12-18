// 密码显隐
// 关闭 visibilityToggle 可移除显隐按钮和密码专用外层，保留表单原有的 Tab 顺序。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [toggle, setToggle] = useState(true)
  const [disabled, set] = useState(false)
  return (
    <P.Flex vertical>
      <P.Input
        type="password"
        visibilityToggle={toggle}
        aria-label="密码"
        placeholder="输入密码"
        disabled={disabled}
      />
      <P.Checkbox label="提供显隐按钮" checked={toggle} onChange={(e) => setToggle(e.target.checked)} />
      <P.Checkbox label="禁用密码框" checked={disabled} onChange={(e) => set(e.target.checked)} />
    </P.Flex>
  )
}
