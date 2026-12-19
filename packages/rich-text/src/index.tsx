import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Editor, createDocument } from '@tiptap/core'
import { EditorState } from '@tiptap/pm/state'
import StarterKit from '@tiptap/starter-kit'

export interface RichTextEditorProps {
  value: string
  onChange?: (html: string) => void
  onConversion?: (before: string, after: string) => void
  readOnly?: boolean
  height?: CSSProperties['height']
  className?: string
}
function supported(html: string) {
  // Work in an inert template. Unrecognized documents stay in source mode.
  const template = document.createElement('template')
  template.innerHTML = html
  return (
    !/<!--|<!doctype|<(?:html|head|body)\b/i.test(html) &&
    [...template.content.querySelectorAll('*')].every(
      (el) =>
        /^(P|H[1-6]|BR|STRONG|B|EM|I|S|U|UL|OL|LI|CODE|PRE|BLOCKQUOTE|HR|A)$/.test(el.tagName) &&
        [...el.attributes].every(
          (a) =>
            el.tagName === 'A' &&
            ['href', 'target', 'rel'].includes(a.name) &&
            (a.name !== 'href' || /^(https?:|mailto:|#|\/)/i.test(a.value)),
        ),
    )
  )
}
// setContent changes the document via a transaction, so undo can bring
// back the previous file. Start a new history when replacing the source.
function replaceDocument(editor: Editor, value: string) {
  const doc = createDocument(value, editor.schema, { preserveWhitespace: true })
  editor.view.updateState(EditorState.create({ doc, plugins: editor.state.plugins }))
}
export function RichTextEditor({
  value,
  onChange,
  onConversion,
  readOnly = false,
  height = 340,
  className,
}: RichTextEditorProps) {
  const host = useRef<HTMLDivElement>(null)
  const changed = useRef(onChange)
  const [editor, attach] = useState<Editor>()
  const [source, showSource] = useState(true)
  const [approvedSource, consent] = useState<string>()
  const converted = approvedSource === value
  const [link, setLink] = useState<string>()
  const [, refresh] = useState(0)
  const locked = readOnly || !onChange
  useEffect(() => {
    changed.current = onChange
  }, [onChange])
  useEffect(() => {
    const safe = supported(value)
    const instance = new Editor({
      element: host.current!,
      extensions: [
        StarterKit.configure({ link: { openOnClick: false, autolink: false, linkOnPaste: false } }),
      ],
      editable: !locked,
      content: safe ? value : '',
      parseOptions: { preserveWhitespace: true },
      editorProps: {
        attributes: { 'aria-label': '富文本内容', role: 'textbox', 'aria-multiline': 'true' },
        handleClick: (_, __, e) => {
          if ((e.target as HTMLElement).closest('a')) e.preventDefault()
          return false
        },
      },
      onUpdate: ({ editor }) => changed.current?.(editor.getHTML()),
      onTransaction: () => refresh((n) => n + 1),
    })
    attach(instance)
    showSource(!safe)
    return () => instance.destroy()
  }, [])
  useEffect(() => {
    editor?.setEditable(!locked, false)
  }, [locked, editor])
  useEffect(() => {
    if (!editor || editor.isDestroyed || source || editor.getHTML() === value) return
    setLink(undefined)
    if (!supported(value)) {
      showSource(true)
      return
    }
    replaceDocument(editor, value)
    refresh((n) => n + 1)
  }, [editor, value, source])
  const incompatible = source && !!editor && typeof document !== 'undefined' && !supported(value)
  function visual() {
    if (!editor || !source || (locked && incompatible)) return
    if (incompatible && !converted) {
      consent(value)
      return
    }
    if (editor.getHTML() !== value) replaceDocument(editor, value)
    if (incompatible) {
      const html = editor.getHTML()
      onConversion?.(value, html)
      onChange?.(html)
    }
    consent(undefined)
    showSource(false)
  }
  const actions = editor
    ? ([
        ['标题', 'heading', () => editor.chain().focus().toggleHeading({ level: 2 }).run()],
        ['加粗', 'bold', () => editor.chain().focus().toggleBold().run()],
        ['斜体', 'italic', () => editor.chain().focus().toggleItalic().run()],
        ['列表', 'bulletList', () => editor.chain().focus().toggleBulletList().run()],
        ['编号', 'orderedList', () => editor.chain().focus().toggleOrderedList().run()],
        ['引用', 'blockquote', () => editor.chain().focus().toggleBlockquote().run()],
        ['代码', 'codeBlock', () => editor.chain().focus().toggleCodeBlock().run()],
        ['链接', 'link', () => setLink(editor.getAttributes('link').href ?? '')],
        ['撤销', '', () => editor.chain().focus().undo().run()],
        ['重做', '', () => editor.chain().focus().redo().run()],
      ] as const)
    : []
  return (
    <section data-pd-component="RichTextEditor" className={className}>
      <div data-tools="">
        <button
          type="button"
          aria-pressed={source}
          onClick={() => {
            consent(undefined)
            setLink(undefined)
            showSource(true)
          }}
        >
          HTML 源码
        </button>
        <button
          type="button"
          aria-pressed={!source}
          disabled={!editor || (incompatible && locked)}
          onClick={visual}
        >
          {converted ? '确认转换' : '富文本'}
        </button>
        {!source &&
          actions.map(([name, mark, run]) => (
            <button
              type="button"
              key={name}
              disabled={locked}
              aria-pressed={mark ? editor?.isActive(mark) : undefined}
              onMouseDown={(e) => e.preventDefault()}
              onClick={run}
            >
              {name}
            </button>
          ))}
      </div>
      {link !== undefined && (
        <div data-tools="">
          <input
            aria-label="链接地址"
            placeholder="https://"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
          <button
            type="button"
            disabled={locked || (!!link && !/^(https?:\/\/|mailto:|#|\/)/i.test(link))}
            onClick={() => {
              const chain = editor!.chain().focus().extendMarkRange('link')
              if (link) chain.setLink({ href: link }).run()
              else chain.unsetLink().run()
              setLink(undefined)
            }}
          >
            应用链接
          </button>
          <button type="button" onClick={() => setLink(undefined)}>
            取消
          </button>
        </div>
      )}
      {incompatible && (
        <div data-info="" role="status">
          此 HTML 含非支持结构，已保留源码。
          {converted ? '转换将删除不支持的标签、样式或资源。请保留原件。' : ''}
        </div>
      )}
      <textarea
        hidden={!source}
        aria-label="HTML 源码"
        value={value}
        readOnly={locked}
        onChange={(e) => {
          consent(undefined)
          onChange?.(e.target.value)
        }}
        style={{ height }}
      />
      <div data-body="" ref={host} hidden={source} style={{ height }} />
    </section>
  )
}
