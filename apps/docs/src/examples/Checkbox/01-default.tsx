// 初始状态
// defaultChecked 设置初始选中状态。点击文字也能切换。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Flex wrap align="center">
      <P.Checkbox label="邮件提醒" defaultChecked />
      <P.Checkbox label="桌面通知" />
      <P.Checkbox label="短信" disabled />
    </P.Flex>
  )
}
