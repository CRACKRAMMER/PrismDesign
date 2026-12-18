// 文档信息
// 传入键值对，展示只读信息。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return <P.Descriptions items={{ 名称: '设计规范', 状态: '已发布', 语言: '中文' }} />
}
