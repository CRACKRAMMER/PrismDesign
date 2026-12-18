import { PrismProvider, type PrismConfig } from '@crackrammer/prism-design-react'
import { useState, useId, type ComponentType } from 'react'
import { Code2, Copy, Check, RotateCcw, Link2, AlertCircle } from 'lucide-react'

// The preview and the copyable code are built from the same standalone TSX file.
// The first two comments supply the title and the usage note.
const views = import.meta.glob<ComponentType>('./examples/*/*.tsx', { eager: true, import: 'default' })
const files = import.meta.glob<string>('./examples/*/*.tsx', {
  eager: true,
  query: '?raw',
  import: 'default',
})
const examples = Object.keys(views)
  .sort()
  .map((path) => {
    const [, , item, filename] = path.split('/')
    const [title, note, ...source] = files[path].split(/\r?\n/)
    if (!title.startsWith('// ') || !note.startsWith('// '))
      throw new Error('Missing example title or note in ' + path)
    return {
      item,
      slug: filename.replace(/^\d+-|\.tsx$/g, ''),
      title: title.slice(3),
      note: note.slice(3),
      source: source.join('\n').trim(),
      View: views[path],
    }
  })
export const examplesFor = (item: string) => examples.filter((x) => x.item === item)

export function ClipboardAction({
  value,
  label = '复制代码',
  link = false,
}: {
  value: string
  label?: string
  link?: boolean
}) {
  const [feedback, set] = useState('')
  const icon = { size: 16, 'aria-hidden': true } as const
  return (
    <button
      type="button"
      title={feedback || label}
      aria-label={feedback || label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          set('已复制')
        } catch {
          set('无法复制，请手动选取')
        }
        window.setTimeout(() => set(''), 2000)
      }}
    >
      {feedback ? (
        feedback === '已复制' ? (
          <Check {...icon} />
        ) : (
          <AlertCircle {...icon} />
        )
      ) : link ? (
        <Link2 {...icon} />
      ) : (
        <Copy {...icon} />
      )}
      {feedback && (
        <span className="copyFeedback" role="status">
          {feedback}
        </span>
      )}
    </button>
  )
}

function ExampleCard({
  example,
  show,
  toggle,
}: {
  example: (typeof examples)[number]
  show: boolean
  toggle: () => void
}) {
  const { item, slug, title, note, source, View } = example
  const [revision, reset] = useState(0)
  const id = useId()
  const url = new URL('#components/' + item + '/' + slug, location.href).href
  return (
    <section className="sample" id={'doc-' + slug} aria-label={title}>
      <div className="samplePreview">
        <View key={revision} />
      </div>
      <div className="sampleDetails">
        <h3>{title}</h3>
        <p>{note}</p>
      </div>
      <div className="sampleActions">
        <button title="重置示例" aria-label="重置示例" onClick={() => reset((v) => v + 1)}>
          <RotateCcw size={15} />
        </button>
        <ClipboardAction link label="复制示例链接" value={url} />
        <ClipboardAction value={source} />
        <button aria-expanded={show} aria-controls={id} onClick={toggle}>
          <Code2 size={16} />
          {show ? '收起代码' : '查看代码'}
        </button>
      </div>
      <pre id={id} hidden={!show} tabIndex={0}>
        <code>{source}</code>
      </pre>
    </section>
  )
}
export function Gallery({
  cards,
  config,
  toolbar,
}: {
  cards: ReturnType<typeof examplesFor>
  config: PrismConfig
  toolbar: React.ReactNode
}) {
  const [opened, set] = useState<string[]>([])
  const all = opened.length === cards.length
  return (
    <section id="doc-examples">
      <div className="sampleHead">
        <h2>代码演示</h2>
        {toolbar}
        <button onClick={() => set(all ? [] : cards.map((x) => x.slug))}>
          <Code2 size={16} />
          {all ? '收起全部代码' : '展开全部代码'}
        </button>
      </div>
      <PrismProvider className="samples" config={config}>
        {cards.map((example) => (
          <ExampleCard
            key={example.slug}
            example={example}
            show={opened.includes(example.slug)}
            toggle={() =>
              set((prev) =>
                prev.includes(example.slug)
                  ? prev.filter((x) => x !== example.slug)
                  : [...prev, example.slug],
              )
            }
          />
        ))}
      </PrismProvider>
    </section>
  )
}
