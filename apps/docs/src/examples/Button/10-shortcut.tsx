// 录制快捷键
// 聚焦按钮后按下组合键，Esc 清空，Tab 退出。
import { useState } from 'react'
import * as P from '@prism-design/react'
import '@prism-design/react/styles.css'
import { shortcutKey } from '@prism-design/shortcuts/react'
export default function Example() {
  const [key, set] = useState('')
  return (
    <P.Button
      onKeyDown={(e) => {
        if (
          e.repeat ||
          e.nativeEvent.isComposing ||
          ['Tab', 'Control', 'Meta', 'Shift', 'Alt'].includes(e.key)
        )
          return
        e.preventDefault()
        e.stopPropagation()
        set(e.key === 'Escape' ? '' : shortcutKey(e))
      }}
    >
      {key || '按下快捷键'}
    </P.Button>
  )
}
