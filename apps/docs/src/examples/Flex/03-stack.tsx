// 垂直排列
// 用 vertical 纵向排列多个操作组，分别控制组内和组间的间距。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Flex vertical>
      <P.Flex wrap align="center">
        <P.Checkbox label="保存草稿" />
        <P.Checkbox label="发送提醒" />
      </P.Flex>
      <P.Flex wrap align="center">
        <P.Button preset="primary">完成</P.Button>
        <P.Button>返回</P.Button>
      </P.Flex>
    </P.Flex>
  )
}
