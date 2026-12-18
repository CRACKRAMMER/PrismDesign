// 页内锚点
// 使用 href 保留链接的打开与复制行为。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  return (
    <P.Menu
      label="章节"
      items={[
        { value: 'nav', label: '横向导航', href: '#components/Menu/menu' },
        { value: 'api', label: '属性说明', href: '#components/Menu/api' },
      ]}
    />
  )
}
