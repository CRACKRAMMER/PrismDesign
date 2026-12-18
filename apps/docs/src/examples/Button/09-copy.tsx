// 复制到剪贴板
// 通过点击事件写入剪贴板。设备拒绝权限时提示手动复制。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [note, set] = useState('复制')
  const text = 'Prism Design'
  return (
    <P.Flex wrap align="center">
      <code>{text}</code>
      <P.Button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            set('已复制')
          } catch {
            set('请手动复制')
          }
        }}
      >
        {note}
      </P.Button>
    </P.Flex>
  )
}
