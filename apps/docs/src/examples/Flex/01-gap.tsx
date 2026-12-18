// 调整间距
// 通过 gap 传入像素值，观察下方操作组的间距变化。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [gap, setGap] = useState(12)
  return (
    <P.Flex vertical>
      <P.Flex wrap align="center" role="group" aria-label="操作工具栏">
        {[4, 12, 24].map((v) => (
          <P.Radio key={v} label={v + ' px'} checked={gap === v} onChange={() => setGap(v)} />
        ))}
      </P.Flex>
      <P.Flex wrap align="center" gap={gap}>
        <P.Button preset="primary">发布</P.Button>
        <P.Button>预览</P.Button>
        <P.Button>取消</P.Button>
      </P.Flex>
    </P.Flex>
  )
}
