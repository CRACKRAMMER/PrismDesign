// 搜索和执行命令
// 输入关键词过滤，按上下方向键跳过禁用项，Enter 确认，Esc 关闭并回到触发按钮。应用负责注册全局快捷键。
import { useState } from 'react'
import { Button, CommandPalette, Flex } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

const items = [
  { value: 'new', label: '新建文档', keywords: ['create'] },
  { value: 'delete', label: '删除文档', disabled: true },
  { value: 'recent', label: '打开最近文档' },
]
export default function Example() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  return (
    <Flex vertical>
      <Button onClick={() => setOpen(true)}>选择命令</Button>
      <CommandPalette open={open} onOpenChange={setOpen} items={items} onSelect={setValue} />
      <output>{items.find((item) => item.value === value)?.label ?? '尚未选择'}</output>
    </Flex>
  )
}
