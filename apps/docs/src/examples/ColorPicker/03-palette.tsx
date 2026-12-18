// 切换预设色
// 将常用色保存在应用中，按钮与颜色面板共用一个值。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [color, setColor] = useState('#5b48ee')
  return (
    <P.Flex vertical>
      <P.ColorPicker
        aria-label="主题色"
        value={color}
        onChange={(e) => setColor(e.currentTarget.value)}
      />
      <P.Flex wrap align="center">
        {['#5b48ee', '#06958e', '#d75521'].map((v) => (
          <P.Button size="small" key={v} aria-pressed={color === v} onClick={() => setColor(v)}>
            <span style={{ width: 12, height: 12, borderRadius: 6, background: v }} />
            {v}
          </P.Button>
        ))}
      </P.Flex>
    </P.Flex>
  )
}
