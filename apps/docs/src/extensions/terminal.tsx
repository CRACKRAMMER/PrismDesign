import { useRef, useState } from 'react'
import { Terminal, type TerminalHandle } from '@crackrammer/prism-design-terminal'
import '@crackrammer/prism-design-terminal/styles.css'
export default function Example() {
  const ref = useRef<TerminalHandle>(null)
  const [locked, lock] = useState(false)
  const [size, resize] = useState('')
  return (
    <>
      <div className="extTools">
        <button aria-pressed={locked} onClick={() => lock(!locked)}>
          只读
        </button>
        <button onClick={() => ref.current?.reset()}>清屏</button>
        <span>{size}</span>
      </div>
      <Terminal
        ref={ref}
        readOnly={locked}
        onResize={(c, r) => resize(c + ' × ' + r)}
        onReady={(term) => {
          term.write('\x1b[36mPrism Design\x1b[0m  /  Local echo\r\n')
          const data = new TextEncoder().encode('本地回显，不执行命令。\r\n$ ')
          term.write(data.slice(0, 2))
          term.write(data.slice(2))
        }}
        onInput={(s) => ref.current?.write(s === '\r' ? '\r\n$ ' : s === '\x7f' ? '\b \b' : s)}
      />
    </>
  )
}
