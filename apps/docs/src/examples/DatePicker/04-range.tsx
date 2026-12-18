// 起止日期
// 使用 DatePicker.Range。选定开始日期后，结束日期不能更早。窄容器中两项会分行显示。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return <P.DatePicker.Range name="booking" label="预订时间" />
}
