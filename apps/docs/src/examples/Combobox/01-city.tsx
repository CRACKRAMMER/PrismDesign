// 输入城市
// 从候选项中选择，也可以直接输入新城市。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Combobox
      aria-label="城市"
      placeholder="选择或输入城市"
      options={['上海', '广州', '杭州', '深圳']}
    />
  )
}
