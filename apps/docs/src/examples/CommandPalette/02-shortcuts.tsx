// 局部快捷键
// 焦点在示例区域内时按 Alt + K。输入框不触发快捷键。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
import { useShortcuts } from '@crackrammer/prism-design-shortcuts/react'
export default function Example() {
  const [open, set] = useState(false)
  const [status, report] = useState('')
  const onKeyDown = useShortcuts({ 'Alt+K': () => set(true) })
  return (
    <div onKeyDown={onKeyDown}>
      <P.Flex vertical>
        <P.Button onClick={() => set(true)}>打开命令 · Alt + K</P.Button>
        <P.Input aria-label="笔记" placeholder="输入时忽略快捷键" />
      </P.Flex>
      <P.CommandPalette
        open={open}
        onOpenChange={set}
        items={[{ value: '保存笔记', label: '保存笔记' }]}
        onSelect={report}
      />
      <output>{status}</output>
    </div>
  )
}
