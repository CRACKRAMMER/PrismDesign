// 图标与文字
// 通过 icon 添加前置图标。只有图标的操作应提供明确的可访问名称。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const plus = (
    <P.Icon aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth={2} />
    </P.Icon>
  )
  return (
    <P.Flex wrap align="center">
      <P.Button icon={plus}>新建项目</P.Button>
      <P.Button iconOnly aria-label="添加" icon={plus} />
    </P.Flex>
  )
}
