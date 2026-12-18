// 时间范围
// 使用 TimePicker.Range 选择同一天的开始和结束时间。结束时间不得早于开始时间。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  return <P.TimePicker.Range label="工作时间" name="work" />
}
