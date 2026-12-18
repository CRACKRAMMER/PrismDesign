import { useShortcuts } from '@crackrammer/prism-design-shortcuts/react'
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'

export default function App() {
  const [value, set] = useState('workspace')
  const items = [
    {
      value: 'workspace',
      label: '工作区',
      content: <P.Input aria-label="笔记" placeholder="在此输入笔记" />,
    },
    { value: 'settings', label: '设置', content: <P.Switch label="显示行号" /> },
  ]
  const onKeyDown = useShortcuts({ 'Alt+1': () => set('workspace'), 'Alt+2': () => set('settings') })
  return (
    <div onKeyDown={onKeyDown}>
      <P.AppShell
        sidebar={<P.Menu label="工作台" items={items} value={value} onChange={set} />}
        footer={
          <P.Container as="footer" role="status">
            Alt + 1 / Alt + 2 切换标签
          </P.Container>
        }
      >
        <P.Tabs items={items} value={value} onChange={set} />
      </P.AppShell>
    </div>
  )
}
