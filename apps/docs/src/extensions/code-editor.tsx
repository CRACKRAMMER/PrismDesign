import { useState } from 'react'
import { CodeEditor } from '@crackrammer/prism-design-code-editor'
import '@crackrammer/prism-design-code-editor/styles.css'
export default function Example() {
  const [values, update] = useState({
    'main.ts': 'export function greet(name: string) {\n  return "你好，" + name\n}',
    'data.json': '{\n  "name": "Prism Design"\n}',
  })
  const [name, show] = useState<keyof typeof values>('main.ts')
  const [saved, save] = useState('')
  return (
    <>
      <div className="extTools">
        {(['main.ts', 'data.json'] as const).map((id) => (
          <button key={id} aria-pressed={id === name} onClick={() => show(id)}>
            {id}
          </button>
        ))}
        <span role="status">{saved}</span>
      </div>
      <CodeEditor
        documentId={name}
        language={name === 'main.ts' ? 'typescript' : 'json'}
        value={values[name]}
        onChange={(v) => {
          save('')
          update({ ...values, [name]: v })
        }}
        onSave={() => save(name + ' 已暂存于当前示例')}
      />
    </>
  )
}
