// 颜色与变体
// 同一个 color 可搭配不同 variant。色板随明暗模式变化，六位色值保持固定。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  return (
    <P.Flex vertical>
      {(['primary', 'purple', '#087552'] as const).map((color) => (
        <P.Flex key={color} wrap align="center">
          <P.Button color={color} variant="solid">
            {color}
          </P.Button>
          <P.Button color={color} variant="outlined">
            描边
          </P.Button>
          <P.Tag color={color}>标签</P.Tag>
          <P.Switch aria-label={color} defaultChecked color={color} />
        </P.Flex>
      ))}
    </P.Flex>
  )
}
