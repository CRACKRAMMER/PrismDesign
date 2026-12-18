// 同步预览
// 手动输入时可能出现不完整的色值。只把合法值用于预览。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [color, setColor] = useState('#087f8c')
  const valid = /^#[0-9a-f]{6}$/i.test(color)
  return (
    <P.Flex vertical>
      <P.ColorPicker
        aria-label="预览颜色"
        value={color}
        onChange={(e) => setColor(e.currentTarget.value)}
      />
      <div style={{ height: 24, borderRadius: 6, background: valid ? color : 'transparent' }} />
      {!valid && <span role="status">请输入 #RRGGBB</span>}
    </P.Flex>
  )
}
