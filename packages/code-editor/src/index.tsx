import {
  useEffect,
  useLayoutEffect,
  useRef,
  useImperativeHandle,
  type Ref,
  type ComponentProps,
} from 'react'
import { basicSetup, EditorView } from 'codemirror'
import {
  EditorState,
  Text,
  Compartment,
  Prec,
  Annotation,
  Transaction,
  type Extension,
} from '@codemirror/state'
import { keymap } from '@codemirror/view'
import { indentWithTab } from '@codemirror/commands'

const remote = Annotation.define<boolean>()
const languages: Record<
  'javascript' | 'typescript' | 'json' | 'markdown' | 'go',
  () => Promise<Extension>
> = {
  javascript: async () => (await import('@codemirror/lang-javascript')).javascript({ jsx: true }),
  typescript: async () =>
    (await import('@codemirror/lang-javascript')).javascript({ typescript: true, jsx: true }),
  json: async () => (await import('@codemirror/lang-json')).json(),
  markdown: async () => (await import('@codemirror/lang-markdown')).markdown(),
  go: async () => (await import('@codemirror/lang-go')).go(),
}
export type CodeLanguage = keyof typeof languages | 'text'
export interface CodeEditorHandle {
  focus(): void
  goToLine(line: number): void
  getValue(): string
}
export interface CodeEditorProps
  extends Omit<ComponentProps<'div'>, 'ref' | 'children' | 'onChange' | 'defaultValue' | 'onError'> {
  ref?: Ref<CodeEditorHandle>
  documentId?: string
  language?: CodeLanguage
  value?: string
  defaultValue?: string
  readOnly?: boolean
  wrap?: boolean
  indentOnTab?: boolean
  onChange?: (value: string) => void
  onSave?: (value: string) => void
  onError?: (error: unknown) => void
}
type Snapshot = { state: EditorState; scroll: ReturnType<EditorView['scrollSnapshot']> }
function behavior(p: CodeEditorProps): Extension {
  return [
    EditorView.editable.of(!p.readOnly),
    EditorState.readOnly.of(!!p.readOnly),
    EditorView.contentAttributes.of({
      'aria-label': p['aria-label'] ?? p.documentId ?? 'Code editor',
      'aria-readonly': String(!!p.readOnly),
      tabindex: '0',
      spellcheck: 'false',
    }),
    p.wrap ? EditorView.lineWrapping : [],
    p.indentOnTab && !p.readOnly ? keymap.of([indentWithTab]) : [],
  ]
}
export function CodeEditor(props: CodeEditorProps) {
  const {
    ref,
    documentId = '',
    language = 'text',
    value,
    defaultValue,
    readOnly,
    wrap,
    indentOnTab,
    onChange,
    onSave,
    onError,
    ...dom
  } = props
  const host = useRef<HTMLDivElement>(null)
  const current = useRef<EditorView | null>(null)
  const latest = useRef(props)
  const cache = useRef(new Map<string, Snapshot>())
  const settings = useRef(new Compartment()).current
  const syntax = useRef(new Compartment()).current
  const separator = useRef(new Compartment()).current
  useImperativeHandle(
    ref,
    () => ({
      focus() {
        current.current?.focus()
      },
      getValue() {
        return current.current?.state.sliceDoc() ?? ''
      },
      goToLine(line) {
        const view = current.current
        if (!view || !Number.isFinite(line)) return
        const pos = view.state.doc.line(
          Math.min(view.state.doc.lines, Math.max(1, Math.trunc(line))),
        ).from
        view.dispatch({
          selection: { anchor: pos },
          effects: EditorView.scrollIntoView(pos, { y: 'center' }),
        })
      },
    }),
    [],
  )
  useLayoutEffect(() => {
    latest.current = props
  })
  useLayoutEffect(() => {
    const saved = cache.current.get(documentId)
    cache.current.delete(documentId)
    const p = latest.current
    const text = p.value ?? p.defaultValue ?? ''
    const reuse = saved && (p.value === undefined || saved.state.sliceDoc() === text)
    const state = reuse
      ? saved.state
      : EditorState.create({
          doc: text,
          extensions: [
            basicSetup,
            separator.of(text.includes('\r\n') ? EditorState.lineSeparator.of('\r\n') : []),
            settings.of(behavior(p)),
            syntax.of([]),
            Prec.highest(
              keymap.of([
                {
                  key: 'Mod-s',
                  run(view) {
                    const options = latest.current
                    if (!options.onSave) return false
                    if (!options.readOnly && !view.composing) options.onSave(view.state.sliceDoc())
                    return true
                  },
                },
              ]),
            ),
            EditorView.updateListener.of((update) => {
              if (
                update.docChanged &&
                update.transactions.some((tr) => tr.docChanged && !tr.annotation(remote))
              ) {
                latest.current.onChange?.(update.state.sliceDoc())
              }
            }),
          ],
        })
    // Restore logical line offsets after measuring the document. Setting
    // scrollTop on a fresh virtualized view can be clamped before layout.
    const view = new EditorView({
      state,
      parent: host.current!,
      scrollTo: reuse ? saved.scroll : undefined,
    })
    current.current = view
    return () => {
      cache.current.set(documentId, {
        state: view.state,
        scroll: view.scrollSnapshot(),
      })
      if (cache.current.size > 8) cache.current.delete(cache.current.keys().next().value!)
      current.current = null
      view.destroy()
    }
  }, [documentId, settings, syntax, separator])
  useLayoutEffect(() => {
    current.current!.dispatch({ effects: settings.reconfigure(behavior(latest.current)) })
  }, [settings, documentId, readOnly, wrap, indentOnTab, props['aria-label']])
  useLayoutEffect(() => {
    const view = current.current!
    if (value === undefined || value === view.state.sliceDoc()) return
    // A reload can change the same document's EOL convention. Decode the
    // incoming text with its own separator before reconfiguring the view.
    const crlf = value.includes('\r\n')
    const doc = Text.of(value.split(crlf ? '\r\n' : /\r\n?|\n/))
    const pos = Math.min(view.state.selection.main.head, doc.length)
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: doc },
      effects: separator.reconfigure(crlf ? EditorState.lineSeparator.of('\r\n') : []),
      selection: { anchor: pos },
      annotations: [remote.of(true), Transaction.addToHistory.of(false)],
    })
  })
  useEffect(() => {
    const view = current.current!
    let disposed = false
    view.dispatch({ effects: syntax.reconfigure([]) })
    if (language !== 'text' && !Object.hasOwn(languages, language))
      latest.current.onError?.(new Error('Unsupported code language: ' + language))
    else if (language !== 'text')
      languages[language]()
        .then((ext) => {
          if (!disposed && current.current === view) view.dispatch({ effects: syntax.reconfigure(ext) })
        })
        .catch((error) => {
          if (!disposed) latest.current.onError?.(error)
        })
    return () => {
      disposed = true
    }
  }, [language, documentId, syntax])
  return (
    <div
      {...dom}
      ref={host}
      data-pd-component="CodeEditor"
      data-language={language}
      data-readonly={!!readOnly}
    />
  )
}
