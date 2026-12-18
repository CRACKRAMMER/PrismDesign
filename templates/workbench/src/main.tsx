import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
import App from './App'
import project from '../prism.json'
const config = P.parseConfig(project)
function Root() {
  const [mode, set] = useState<P.Preference['mode']>('system')
  return (
    <P.PrismProvider
      config={config}
      mode={mode}
      style={{ minHeight: '100dvh', background: 'var(--pd-canvas)', padding: '6vw' }}
    >
      <P.Flex vertical style={{ maxWidth: 780, margin: 'auto' }}>
        <P.Flex align="center" justify="space-between" wrap>
          <strong>Prism · workbench</strong>
          <P.Select.List
            label="明暗模式"
            searchable={false}
            options={[
              { value: 'light', label: '浅色' },
              { value: 'dark', label: '深色' },
              { value: 'system', label: '跟随系统' },
            ]}
            value={[mode]}
            onChange={([next]) => {
              if (next === 'light' || next === 'dark' || next === 'system') set(next)
            }}
          />
        </P.Flex>
        <App />
      </P.Flex>
    </P.PrismProvider>
  )
}
createRoot(document.getElementById('root')!).render(<Root />)
