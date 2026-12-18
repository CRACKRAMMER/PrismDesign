// 语言切换
// 切换语言包，观察空状态的内置文案。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [locale, set] = useState<'zh-CN' | 'en-US'>('zh-CN')
  return (
    <P.PrismProvider locale={locale}>
      <P.Segmented
        aria-label="语言"
        value={locale}
        onChange={set}
        options={[
          { value: 'zh-CN', label: '中文' },
          { value: 'en-US', label: 'English' },
        ]}
      />
      <P.Empty />
    </P.PrismProvider>
  )
}
