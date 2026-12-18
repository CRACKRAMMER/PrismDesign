// 数字验证码
// 保留前导零，允许粘贴并使用系统的一次性验证码填充。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [pin, set] = useState('')
  return (
    <P.Input
      aria-label="验证码"
      placeholder="6 位验证码"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9]{6}"
      value={pin}
      onChange={(e) => set(e.currentTarget.value.replace(/[^0-9]/g, '').slice(0, 6))}
    />
  )
}
