// 标签输入
// 按回车添加，忽略重复项和输入法合成中的按键。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [items, save] = useState(['文档'])
  return (
    <P.Flex wrap align="center">
      {items.map((x) => (
        <P.Tag key={x} onRemove={() => save(items.filter((v) => v !== x))}>
          {x}
        </P.Tag>
      ))}
      <P.Input
        placeholder="输入标签后按回车"
        aria-label="添加标签"
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
          e.preventDefault()
          const v = e.currentTarget.value.trim()
          if (v && !items.includes(v)) save([...items, v])
          e.currentTarget.value = ''
        }}
      />
    </P.Flex>
  )
}
