// 项目命名色
// 在配置里定义浅色与深色色值。通过 CLI 同步后也可以直接传入 color="brand"。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const config = P.parseConfig({
    version: 1,
    colors: { brand: { light: '#6334c4', dark: '#e1c9ff' } },
    components: { Button: { defaults: { color: 'brand' } } },
  })
  return (
    <P.Flex wrap>
      {(['light', 'dark'] as const).map((mode) => (
        <P.PrismProvider
          key={mode}
          config={config}
          mode={mode}
          style={{ padding: 12, background: 'var(--pd-surface)', borderRadius: 12 }}
        >
          <P.Button variant="solid">{mode === 'dark' ? '深色' : '浅色'}</P.Button>
        </P.PrismProvider>
      ))}
    </P.Flex>
  )
}
