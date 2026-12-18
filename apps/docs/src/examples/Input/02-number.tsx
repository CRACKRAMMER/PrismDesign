// 数字输入
// 保留原生数值范围和步长约束，事件中的 value 仍为字符串。
import { Input } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return <Input type="number" min={1} max={99} step={1} defaultValue={3} aria-label="数量" />
}
