// 明暗模式切换
// 用单选值控制局部 PrismProvider，切换仅影响这块预览。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [mode, set] = useState<P.Preference['mode']>('system')
  return (
    <P.PrismProvider
      mode={mode}
      style={{ padding: 16, borderRadius: 12, background: 'var(--pd-surface)' }}
    >
      <P.Select.List
        label="明暗模式"
        searchable={false}
        value={[mode]}
        onChange={([v]) => {
          if (v === 'light' || v === 'dark' || v === 'system') set(v)
        }}
        options={[
          { value: 'system', label: '跟随系统' },
          { value: 'light', label: '浅色' },
          { value: 'dark', label: '深色' },
        ]}
      />
    </P.PrismProvider>
  )
}
