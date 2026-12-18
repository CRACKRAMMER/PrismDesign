// 受控日期
// 选择交付日期后，下方摘要同步更新。清空输入会撤销选择。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [date, setDate] = useState('2026-12-18')
  return (
    <P.Flex vertical>
      <P.DatePicker
        aria-label="交付日期"
        value={date}
        onChange={(e) => setDate(e.currentTarget.value)}
      />
      <output>预计交付 · {date || '待定'}</output>
    </P.Flex>
  )
}
