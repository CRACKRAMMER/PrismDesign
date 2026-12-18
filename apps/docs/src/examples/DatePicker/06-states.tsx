// 只读与禁用
// 只读字段仍会随表单提交，禁用字段不参与提交。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Flex vertical>
      <P.DatePicker readOnly aria-label="只读日期" defaultValue="2026-12-18" />
      <P.DatePicker disabled aria-label="禁用日期" defaultValue="2026-12-19" />
    </P.Flex>
  )
}
