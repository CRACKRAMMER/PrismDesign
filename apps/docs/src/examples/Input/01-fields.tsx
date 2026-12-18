// 输入框外观
// 通过 variant 切换边框、填充和下划线。字段的值、焦点和清空操作互相独立。
import { Input, Flex } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <Flex vertical>
      <Input variant="outlined" aria-label="标题" placeholder="标题" clearable />
      <Input variant="filled" aria-label="作者" placeholder="作者" />
      <Input variant="underline" aria-label="出处" placeholder="出处" />
    </Flex>
  )
}
