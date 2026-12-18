// 文字头像
// 未指定图片时显示名称的前两个字符。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Flex align="center">
      <P.Avatar alt="林夏" />
      <P.Avatar alt="Alex" size={48} shape="square" shadow="soft" />
    </P.Flex>
  )
}
