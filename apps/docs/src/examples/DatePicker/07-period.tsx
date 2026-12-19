// 选择年月或周
// 按年、月或 ISO 周选择。周的第一天为星期一，跨年时以 ISO 周年为准。
import { Flex, DatePicker } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <Flex vertical>
      <DatePicker picker="year" aria-label="年份" />
      <DatePicker picker="month" aria-label="月份" />
      <DatePicker picker="week" aria-label="周" />
    </Flex>
  )
}
