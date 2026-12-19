import { createRoot, hydrateRoot } from 'react-dom/client'
import { createRef } from 'react'
import { flushSync } from 'react-dom'
import { CodeEditor } from '../../packages/code-editor/dist/index.js'
import { Terminal } from '../../packages/terminal/dist/index.js'
import { DataGrid } from '../../packages/grid/dist/index.js'
import { VideoPlayer } from '../../packages/media/dist/index.js'
import '../../packages/grid/dist/styles.css'
import '../../packages/media/dist/styles.css'
import '../../packages/terminal/dist/styles.css'
import '../../packages/code-editor/dist/styles.css'

const host = document.querySelector('main')
const ref = createRef()
const events = []
const record = (...args) => events.push(args)
Object.assign(window, { events, ref })
if (host.firstElementChild) {
  let snapshot = {
    position: 0,
    duration: 60,
    playing: true,
    rate: 1,
    volume: 1,
    muted: false,
    sourceId: 'first',
  }
  const listeners = new Set()
  const controller = {
    getSnapshot: () => snapshot,
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    play() {},
    pause() {
      return new Promise((_, reject) => {
        window.reject = () => reject(new Error('old request'))
      })
    },
    seek(n) {
      record('seek', n)
    },
    setVolume(n) {
      record('volume', n)
    },
  }
  window.advance = () => {
    snapshot = { ...snapshot, sourceId: 'second' }
    listeners.forEach((fn) => fn())
  }
  window.before = host.firstElementChild
  hydrateRoot(
    host,
    <VideoPlayer controller={controller} onError={(e) => record('error', e.message)} />,
    { onRecoverableError: (e) => record('hydration', e.message) },
  )
} else {
  const root = createRoot(host)
  const tools = {
    editor: (
      <CodeEditor
        ref={ref}
        onSave={(value) => record('save', value)}
        onError={(e) => record('error', e.message)}
      />
    ),
    terminal: (
      <Terminal
        ref={ref}
        onReady={(term) => {
          window.ready = term
          record('ready')
        }}
        onResize={(c, r) => record('size', c, r)}
        onInput={(s) => record('input', s)}
      />
    ),
    grid: (
      <DataGrid
        rows={[1, 2]}
        rowKey={(id) => id}
        ref={ref}
        columns={[
          {
            key: 'amount',
            title: 'Qty',
            value: String,
            editable: true,
            validate: (text) => (Number(text) > 0 ? undefined : 'Required'),
          },
        ]}
        onEdit={(id, key, value) => record('edit', id, key, value)}
      />
    ),
  }
  window.show = (kind, props = {}) => {
    const element = tools[kind]
    flushSync(() => root.render(element ? <element.type {...element.props} {...props} /> : null))
  }
}
