// 操作层级
// 同一组操作只突出一个主要动作。删除等高风险操作使用 danger。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Flex wrap align="center">
      <P.Button preset="primary">保存</P.Button>
      <P.Button>取消</P.Button>
      <P.Button variant="text">预览</P.Button>
      <P.Button preset="danger">删除</P.Button>
    </P.Flex>
  )
}
