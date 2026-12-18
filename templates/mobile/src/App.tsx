import { useState, useEffect } from 'react'
import * as P from '@crackrammer/prism-design-react'

export default function App() {
  const [tab, select] = useState('home'),
    [open, set] = useState(false)
  return (
    <P.Flex vertical>
      <P.Card>
        <h2>{tab === 'home' ? '今日' : '收藏'}</h2>
        <P.Button onClick={() => set(true)}>筛选内容</P.Button>
      </P.Card>
      <P.Dialog placement="bottom" title="筛选" open={open} onOpenChange={set}>
        <P.Checkbox label="仅看未读" />
      </P.Dialog>
      <P.Menu
        orientation="horizontal"
        variant="solid"
        value={tab}
        onChange={select}
        items={[
          { label: '今日', value: 'home' },
          { label: '收藏', value: 'saved' },
        ]}
      />
    </P.Flex>
  )
}
