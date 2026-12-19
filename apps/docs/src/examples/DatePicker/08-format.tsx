// 自定义日期与受控区间
// 单日按日/月/年显示和提交，禁用周日。区间采用 ISO 日期，起止日期互相限制。
import { useState } from 'react'
import { DatePicker, Flex, Button } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [range, set] = useState<[string, string]>(['2026-12-07', '2026-12-12'])
  return (
    <Flex vertical>
      <DatePicker
        format="DD/MM/YYYY"
        defaultValue="07/12/2026"
        disabledDate={(s) => new Date(s + 'T00:00:00Z').getUTCDay() === 0}
      />
      <DatePicker.Range value={range} onChange={set} />
      <Button onClick={() => set(['', ''])}>清空区间</Button>
    </Flex>
  )
}
