// 按钮尺寸
// small 适合密集工具栏，medium 是库默认值，large 适合突出的入口。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Flex wrap align="center">
      <P.Button size="small">小号</P.Button>
      <P.Button size="medium">默认</P.Button>
      <P.Button size="large">大号</P.Button>
    </P.Flex>
  )
}
