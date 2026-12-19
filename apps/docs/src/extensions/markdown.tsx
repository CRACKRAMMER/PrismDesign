import { useRef, useState } from 'react'
import { Markdown } from '@crackrammer/prism-design-markdown'
import '@crackrammer/prism-design-markdown/styles.css'
export default function Example() {
  const [value, change] = useState(
    '# 设计走查\n\n> 迭代 03 · 交互稿\n\n- [x] 检查键盘操作\n- [ ] 补充窄屏示例\n\n| 页面 | 状态 |\n| --- | --- |\n| 工作台 | 已就绪 |\n| 移动端 | 校对中 |',
  )
  const [name, setName] = useState('设计走查')
  const [error, fail] = useState('')
  const request = useRef(0)
  return (
    <>
      <div className="extTools">
        <label className="pickFile">
          打开 Markdown
          <input
            aria-label="打开 Markdown"
            type="file"
            accept=".md,.markdown,text/markdown"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              e.target.value = ''
              const id = ++request.current
              try {
                const source = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
                  await file.arrayBuffer(),
                )
                if (id !== request.current) return
                setName(file.name.replace(/\.(?:md|markdown)$/i, ''))
                change(source)
                fail('')
              } catch {
                if (id === request.current) fail('读取失败，请选择 UTF-8 编码的 Markdown 文件。')
              }
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            const a = document.createElement('a')
            a.href = URL.createObjectURL(new Blob([value], { type: 'text/markdown;charset=utf-8' }))
            a.download = name + '-副本.md'
            a.click()
            setTimeout(() => URL.revokeObjectURL(a.href), 30000)
          }}
        >
          下载 Markdown 副本
        </button>
        {error && <span role="alert">{error}</span>}
      </div>
      <Markdown
        defaultMode="split"
        value={value}
        onChange={(text) => {
          request.current++
          change(text)
        }}
      />
    </>
  )
}
