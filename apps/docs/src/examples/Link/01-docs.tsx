// 链接样式
// 通过颜色和字重突出主要链接。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Flex wrap>
      <P.Link href="https://projects.crackrammer.com/prism-design/" target="_blank" rel="noreferrer">
        项目官网
      </P.Link>
      <P.Link href="https://projects.crackrammer.com/prism-design/#start" weight="bold" color="purple">
        接入指南
      </P.Link>
    </P.Flex>
  )
}
