// 页面层级
// 上级页面可点击，末项标记当前页面。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Breadcrumb>
      <a href="https://projects.crackrammer.com/">项目</a>
      <span aria-current="page">Prism Design</span>
    </P.Breadcrumb>
  )
}
