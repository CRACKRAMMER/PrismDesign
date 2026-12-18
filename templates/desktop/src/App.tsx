import { useState, useEffect } from 'react'
import * as P from '@crackrammer/prism-design-react'
import { desktopWindow } from '@crackrammer/prism-design-tauri'
export default function App() {
  const [win, set] = useState<Awaited<ReturnType<typeof desktopWindow>>>(null)
  const [status, report] = useState('浏览器预览，原生能力不可用')
  useEffect(() => {
    let active = true
    desktopWindow()
      .then((v) => {
        if (active && v) {
          set(v)
          report('已连接桌面宿主')
        }
      })
      .catch((e) => report(String(e)))
    return () => {
      active = false
    }
  }, [])
  const check = async () => {
    try {
      const { invoke } = await import('@tauri-apps/api/core')
      report(await invoke<string>('check_update'))
    } catch (e) {
      report(String(e))
    }
  }
  return (
    <P.Flex vertical>
      <P.Container as="header" fluid>
        <P.Flex align="center" justify="space-between" wrap>
          <strong>Prism Desktop</strong>
          {win && (
            <P.Flex>
              <P.Button aria-label="最小化" onClick={win.minimize}>
                −
              </P.Button>
              <P.Button aria-label="最大化" onClick={win.toggleMaximize}>
                □
              </P.Button>
              <P.Button aria-label="关闭" onClick={win.close}>
                ×
              </P.Button>
            </P.Flex>
          )}
        </P.Flex>
      </P.Container>
      <P.Card>
        <P.Flex align="center" justify="space-between">
          <span>0.1.0</span>
          <P.Button disabled={!win} onClick={check}>
            检查更新
          </P.Button>
        </P.Flex>
        <div role="status">{status || (!win ? '请使用桌面客户端检查更新' : '')}</div>
      </P.Card>
    </P.Flex>
  )
}
