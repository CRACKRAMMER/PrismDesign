// 逐项覆盖预设
// primary 提供主色和实心外观。显式传入 variant 只覆盖外观，size 和 shape 可以独立设置。
import { Button, Flex } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <Flex wrap align="center">
      <Button preset="primary" variant="outlined" shape="round">
        保存
      </Button>
      <Button variant="filled" color="success">
        通过
      </Button>
      <Button variant="link" color="primary">
        查看详情
      </Button>
    </Flex>
  )
}
