// 紧凑工具栏
// compact 合并相邻控件边框。普通布局用 separator 插入分隔符。
import { useState } from 'react'
import { Flex, Button } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [align, set] = useState('居中')
  return (
    <Flex vertical>
      <Flex compact>
        {['左对齐', '居中', '右对齐'].map((x) => (
          <Button
            key={x}
            aria-pressed={align === x}
            variant={x === align ? 'filled' : 'outlined'}
            onClick={() => set(x)}
          >
            {x}
          </Button>
        ))}
      </Flex>
      <Flex separator="·">
        <span>段落</span>
        <span>{align}</span>
      </Flex>
    </Flex>
  )
}
