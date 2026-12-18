// 设置项
// 容器管理留白与边框，开关直接使用表单事件。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  return (
    <P.Container fluid variant="outlined">
      <P.Flex align="center" justify="space-between" wrap>
        <span>消息提醒</span>
        <P.Switch aria-label="消息提醒" defaultChecked />
      </P.Flex>
    </P.Container>
  )
}
