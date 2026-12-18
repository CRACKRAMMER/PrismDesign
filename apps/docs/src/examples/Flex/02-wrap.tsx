// 自动换行
// wrap 开启换行。缩小窗口时，每个标签仍保持完整。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Flex wrap align="center">
      {[
        '设计规范',
        '基础控件',
        '响应式布局',
        '多语言',
        '键盘导航',
        '主题变量',
        '深色模式',
        '可访问性',
      ].map((x) => (
        <P.Tag key={x}>{x}</P.Tag>
      ))}
    </P.Flex>
  )
}
