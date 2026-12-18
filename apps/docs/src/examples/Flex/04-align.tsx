// 对齐方式
// 将 align 设为 flex-end，可让不同高度的按钮底部对齐。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Flex wrap align="flex-end">
      <P.Button size="small">小号</P.Button>
      <P.Button>默认</P.Button>
      <P.Button size="large">大号</P.Button>
    </P.Flex>
  )
}
