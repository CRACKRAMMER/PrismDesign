// 代码预览与草稿
// 切换文件会保留草稿，编辑时按 Ctrl 或 ⌘ + S 保存到当前示例。长文件按行虚拟化，刷新后还原。
import { useState } from 'react'
import {
  Button,
  CodeBlock,
  Flex,
  Segmented,
  Textarea,
  VirtualList,
} from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

const initial = {
  'app.ts': 'export const title = "Prism Design"\n',
  'items.ts': Array.from({ length: 1000 }, (_, i) => 'export const item' + i + ' = ' + i).join('\n'),
}
type FileName = keyof typeof initial
export default function Example() {
  const [file, choose] = useState<FileName>('app.ts')
  const [saved, save] = useState(initial)
  const [drafts, update] = useState(initial)
  const [editing, edit] = useState(false)
  const text = drafts[file]
  const lines = text.split('\n')
  const dirty = text !== saved[file]
  function commit() {
    save({ ...saved, [file]: text })
    edit(false)
  }
  return (
    <Flex vertical>
      <Flex wrap align="center" justify="space-between">
        <Segmented
          aria-label="选择文件"
          value={file}
          options={(Object.keys(initial) as FileName[]).map((name) => ({
            value: name,
            label: name + (saved[name] === drafts[name] ? '' : ' *'),
          }))}
          onChange={(name) => {
            choose(name)
            edit(false)
          }}
        />
        <Button onClick={() => edit(!editing)}>{editing ? '预览' : '编辑'}</Button>
      </Flex>
      {editing ? (
        <Textarea
          aria-label={'编辑 ' + file}
          autoFocus
          spellCheck={false}
          rows={8}
          style={{ fontFamily: 'monospace', lineHeight: 1.6 }}
          value={text}
          onChange={(e) => update({ ...drafts, [file]: e.currentTarget.value })}
          onKeyDown={(e) => {
            if (!e.nativeEvent.isComposing && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
              e.preventDefault()
              commit()
            }
          }}
        />
      ) : lines.length > 300 ? (
        <VirtualList
          key={file}
          aria-label="按行预览"
          height={192}
          itemHeight={24}
          items={lines}
          itemKey={(_, index) => index}
          renderItem={(line, index) => (
            <div style={{ fontFamily: 'monospace', whiteSpace: 'pre', lineHeight: '24px' }}>
              <span
                aria-hidden
                style={{
                  display: 'inline-block',
                  width: '5ch',
                  userSelect: 'none',
                  color: 'var(--pd-muted)',
                }}
              >
                {index + 1}
              </span>
              {line}
            </div>
          )}
        />
      ) : (
        <CodeBlock>{text || ' '}</CodeBlock>
      )}
      <Flex wrap align="center">
        <output>
          {dirty ? '有未保存的修改' : '已保存到示例'} · {lines.length} 行
        </output>
        <Button disabled={!dirty} onClick={commit}>
          保存草稿
        </Button>
        <Button disabled={!dirty} onClick={() => update({ ...drafts, [file]: saved[file] })}>
          还原当前文件
        </Button>
      </Flex>
    </Flex>
  )
}
