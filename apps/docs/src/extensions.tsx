import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react'
import { ClipboardAction } from './gallery'
import { catalog } from './extension-catalog'
import api from './extension-api.json'
import { version } from '../../../packages/react/package.json'
import './extensions.css'
const modules = import.meta.glob<{ default: ComponentType }>('./extensions/*.tsx')
const code = import.meta.glob<string>('./extensions/*.tsx', { query: '?raw', import: 'default' })
const entries = catalog.map(([id, name, title, description]) => {
  const path = './extensions/' + id + '.tsx'
  return { id, name, title, description, Demo: lazy(modules[path]), source: code[path] }
})
function Source({ current }: { current: (typeof entries)[number] }) {
  const [source, set] = useState<string | null>('')
  useEffect(() => {
    let live = true
    current.source().then(
      (code) => {
        if (live) set(code)
      },
      () => {
        if (live) set(null)
      },
    )
    return () => {
      live = false
    }
  }, [current])
  return (
    <details>
      <summary>查看示例代码</summary>
      {source ? (
        <>
          <div className="sampleActions">
            <ClipboardAction link label="复制示例链接" value={location.href} />
            <ClipboardAction value={source} />
          </div>
          <pre tabIndex={0}>
            <code>{source}</code>
          </pre>
        </>
      ) : (
        <span role="status">
          {source === null ? '示例代码加载失败，请刷新后重试。' : '正在读取示例…'}
        </span>
      )}
    </details>
  )
}
export default function Extensions({ name, archiveUrl }: { name: string; archiveUrl?: string }) {
  const current = entries.find((e) => e.id === name) ?? entries[0]
  const { Demo } = current
  return (
    <div className="extensions">
      <nav aria-label="可选扩展">
        <strong>可选扩展</strong>
        {entries.map((e) => (
          <a key={e.id} href={'#extensions/' + e.id} aria-current={e === current ? 'page' : undefined}>
            {e.title}
          </a>
        ))}
      </nav>
      <section key={current.id}>
        <p>
          v{version}
          {archiveUrl ? (
            <a href={archiveUrl}> · 从 GitHub 下载扩展包与安装说明</a>
          ) : (
            <a
              href={`https://www.npmjs.com/package/@crackrammer/prism-design-${current.id}/v/${version}`}
            >
              {' '}
              · npm
            </a>
          )}
        </p>
        <h1>{current.name}</h1>
        <p>{current.description}</p>
        <Suspense fallback={<p role="status">正在加载组件…</p>}>
          <Demo />
        </Suspense>
        <Source current={current} />
        <details>
          <summary>组件 API</summary>
          <p>
            <code>@crackrammer/prism-design-{current.id}</code>
          </p>
          {current.id === 'media' && (
            <p>src 和 controller 二选一。使用外部控制器时，宿主负责加载和销毁播放节点。</p>
          )}
          {current.name.split(' · ').map((component) => (
            <div key={component}>
              <h2>{component}</h2>
              <dl className="extProps">
                {api[component as keyof typeof api].map((field) => (
                  <div key={field.name}>
                    <dt>
                      <code>{field.name}</code>
                      {field.required && '（必填）'}
                    </dt>
                    <dd>
                      <code>{field.type}</code>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </details>
        <p>文件仅在本页处理，切换示例前请导出需要保留的修改。</p>
      </section>
    </div>
  )
}
