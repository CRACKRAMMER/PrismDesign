import { createRoot } from 'react-dom/client'
import { invoke, isTauri } from '@tauri-apps/api/core'
import { hostPreferences } from '@crackrammer/prism-design-tauri'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
import App from './App'
import project from '../prism.json'
const config = P.parseConfig(project)
const storage = isTauri()
  ? hostPreferences<P.Preference>(
      async () => P.preferences(JSON.parse((await invoke<string | null>('read_preferences')) ?? 'null')),
      (value) => invoke('save_preferences', { data: JSON.stringify(value) }),
    )
  : P.browserStore()
function Root() {
  const { value, update, error } = P.usePreferences(storage, P.defaults, ['mode'])
  return (
    <P.PrismProvider
      config={config}
      {...value}
      style={{ minHeight: '100dvh', background: 'var(--pd-canvas)', padding: '6vw' }}
    >
      <P.Flex vertical style={{ maxWidth: 780, margin: 'auto' }}>
        <P.Flex align="center" justify="space-between" wrap>
          <strong>Prism · desktop</strong>
          <P.Select.List
            label="明暗模式"
            searchable={false}
            options={[
              { value: 'light', label: '浅色' },
              { value: 'dark', label: '深色' },
              { value: 'system', label: '跟随系统' },
            ]}
            value={[value.mode]}
            onChange={([next]) => {
              if (next === 'light' || next === 'dark' || next === 'system')
                update({ ...value, mode: next })
            }}
          />
        </P.Flex>
        {!!error && <P.Card role="alert">偏好存储不可用</P.Card>}
        <App />
      </P.Flex>
    </P.PrismProvider>
  )
}
createRoot(document.getElementById('root')!).render(<Root />)
