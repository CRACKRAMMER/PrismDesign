import { createRoot } from 'react-dom/client'
import { useState, useRef, useLayoutEffect } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

declare global {
  interface Window {
    events: unknown[]
    back: typeof P.handleBack
    answer?: (flag: boolean) => void
    show: (name: string) => void
    pause?: (pause: boolean) => void
  }
}
window.back = P.handleBack
const log = (x: unknown) => {
  window.events.push(x)
  window.dispatchEvent(new Event('prism-example'))
}
const options = Array.from({ length: 7 }, (_, i) => ({
  value: String(i),
  label: 'Book ' + i,
  group: i < 3 ? 'A' : 'B',
  description: 'Record ' + i,
  disabled: i === 2,
}))

function Reader({ size = 7 }: { size?: number }) {
  return (
    <P.Dialog.Root onOpenChange={(_, info) => log(info.reason)}>
      <P.Dialog.Trigger>Edit</P.Dialog.Trigger>
      <P.Dialog.Content>
        <P.Dialog.Title>Settings</P.Dialog.Title>
        <P.PrismProvider accent="#118844">
          <P.Input aria-label="Draft" defaultValue="Unchanged" />
          <P.Select.List
            label="Books"
            defaultValue={['0']}
            options={options.slice(0, size)}
            sheetWhen={(w, n) => w < 640 && n > 5}
            onChange={log}
          />
          <P.Button onClick={() => log('delete')}>Delete</P.Button>
        </P.PrismProvider>
      </P.Dialog.Content>
    </P.Dialog.Root>
  )
}
function Ray() {
  const [value, set] = useState(['6', '2', 'outside'])
  return (
    <P.Select.List
      label="Nodes"
      multiple
      options={options}
      value={value}
      bulkValues={['0', '1', '2', '3', '4']}
      sheetWhen={(w) => w < 768}
      onChange={(v) => {
        log(v)
        set(v)
      }}
    />
  )
}
function Legacy() {
  const ref = useRef<HTMLButtonElement>(null)
  const [open, set] = useState(false)
  return (
    <P.Dialog title="Host" defaultOpen>
      <button ref={ref} onClick={() => set(true)}>
        Legacy
      </button>
      <P.FloatingPanel
        open={open}
        anchor={ref}
        onDismiss={(r) => {
          log(r)
          set(false)
        }}
        container={document.body}
        focusOnOpen
        allowSameLayerClick
      >
        <button>Old option</button>
      </P.FloatingPanel>
      <button onClick={() => log('apply')}>Apply</button>
    </P.Dialog>
  )
}
function Form() {
  const [value, set] = useState('abc')
  return (
    <>
      <P.Input
        value={value}
        clearable
        aria-label="Draft"
        onChange={(e) => {
          log(e.target.value)
          set(e.target.value)
        }}
      />
      <label>
        Enable
        <P.Switch wrapLabel={false} onChange={(e) => log(e.target.checked)} />
      </label>
      <P.Checkbox label="Partial" indeterminate />
      <P.LocaleProvider messages={{ retry: 'Try again' }}>
        <P.Upload onRetry={() => {}} />
      </P.LocaleProvider>
      <P.Tag role="status">Online</P.Tag>
      <P.Card role="status" onDismiss={() => {}}>
        Message
      </P.Card>
      <P.Empty />
      <P.Mentions users={[]} />
      <P.Card>
        v0 <P.Button disabled>Check for updates</P.Button>
      </P.Card>
      <P.Table rows={[]} rowKey={() => ''} columns={[]} loading onSelect={() => {}} />
      <P.Container as="header">
        App <P.Button>Close</P.Button>
      </P.Container>
    </>
  )
}
function Toast() {
  const [expanded, pause] = useState(false)
  window.pause = pause
  return (
    <P.Toast.Viewport position="bottom-end">
      <P.Toast expanded={expanded} duration={1000} onClose={() => log('done')}>
        <button>Details</button>
      </P.Toast>
      <P.Toast duration={0} onClose={() => log('sticky')}>
        Sticky
      </P.Toast>
    </P.Toast.Viewport>
  )
}
function Forced() {
  const [open, set] = useState(true)
  window.answer = set
  return (
    <P.Dialog title="Host" open={open} onOpenChange={set}>
      <P.Popover trigger="Choices">
        <button>Inside</button>
      </P.Popover>
    </P.Dialog>
  )
}
function Host({ register }: { register: boolean }) {
  const panel = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    panel.current!.setAttribute('closedby', 'any')
    panel.current!.showModal()
  }, [])
  P.useLayer({
    open: register,
    modal: true,
    panel,
    onDismiss: (r) => {
      log(r)
      panel.current!.close()
    },
  })
  const [edit, set] = useState(true)
  return (
    <dialog ref={panel}>
      <P.Input defaultValue="draft" aria-label="Draft" />
      <P.Popover
        trigger="Open"
        onEscapeKeyDown={(e) => {
          if (edit) {
            e.preventDefault()
            set(false)
            log('edit')
          }
        }}
      >
        <input aria-label="Editor" />
      </P.Popover>
    </dialog>
  )
}
function NativeInputs() {
  const ref = useRef<HTMLInputElement>(null)
  const [toggle, set] = useState(false)
  window.answer = set
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        log([
          ref.current === e.currentTarget.elements.namedItem('secret'),
          new FormData(e.currentTarget).get('secret'),
        ])
      }}
    >
      <P.Input
        name="secret"
        autoComplete="current-password"
        ref={ref}
        type="password"
        visibilityToggle={toggle}
      />
      <button type="submit">Submit</button>
      <P.Input type="password" visibilityToggle={false} disabled value="fixed" clearable />
      <P.Input type="search" nativeAppearance />
      <P.Checkbox nativeAppearance defaultChecked />
      <P.Slider nativeAppearance />
      <P.Input hidden type="file" onChange={(e) => log(e.target.files?.[0].name)} />
    </form>
  )
}
const historyItems = Array.from({ length: 1000 }, (_, i) => i)
function HistoryList({ measure = true }: { measure?: boolean }) {
  const [all, set] = useState(false)
  window.answer = set
  return (
    <P.VirtualList
      measure={measure}
      height={200}
      items={all ? historyItems : historyItems.slice(100)}
      itemKey={(id) => id}
      itemHeight={34}
      renderItem={(id) => (
        <div data-line={id} style={{ height: measure ? (id % 2 ? 25 : 45) : 34 }}>
          <input aria-label={'Line ' + id} defaultValue={String(id)} />
        </div>
      )}
    />
  )
}
function BoundedMenu() {
  const anchor = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button ref={anchor} style={{ position: 'fixed', top: 406, left: 60, width: 200, height: 32 }}>
        Profiles
      </button>
      <P.FloatingPanel
        open
        anchor={anchor}
        onDismiss={() => {}}
        matchAnchorWidth
        align="end"
        viewportPadding={10}
        flipThreshold={230}
        minWidth={352}
        maxHeight={400}
      >
        <div style={{ height: 700 }}>Profiles</div>
      </P.FloatingPanel>
    </>
  )
}
function CompoundTrigger() {
  const [open, setOpen] = useState(false)
  const group = useRef<HTMLDivElement>(null)
  const primary = useRef<HTMLButtonElement>(null)
  return (
    <>
      <div ref={group}>
        <button ref={primary} onClick={() => setOpen(!open)}>
          Filter
        </button>
        <button onClick={() => log('clear')}>Clear</button>
      </div>
      <P.FloatingPanel
        anchor={group}
        returnFocusRef={primary}
        open={open}
        focusOnOpen
        onDismiss={() => setOpen(false)}
      >
        <button>Inside</button>
      </P.FloatingPanel>
      <button style={{ position: 'fixed', bottom: 10 }} onClick={() => log('outside')}>
        Outside
      </button>
    </>
  )
}
function Sample({ name }: { name: string }) {
  switch (name) {
    case 'compound':
      return <CompoundTrigger />
    case 'eight-items':
    case 'short-list':
    case 'virtual-short':
      return (
        <div style={{ width: 180, margin: 32 }}>
          <P.Select.List
            label="Status"
            searchable={false}
            value={['2']}
            onChange={log}
            virtual={name === 'virtual-short'}
            options={Array.from(
              { length: name === 'virtual-short' ? 1000 : name === 'eight-items' ? 8 : 6 },
              (_, i) => ({
                value: String(i),
                label: i === 3 || i === 4 ? 'Intermediate option with extra text' : 'Item ' + i,
              }),
            )}
            sheetWhen={(width, count) => width < 640 && count > 5}
          />
        </div>
      )
    case 'native-host':
    case 'registered-host':
      return <Host register={name === 'registered-host'} />
    case 'native-inputs':
      return <NativeInputs />
    case 'history':
    case 'fixed-history':
      return <HistoryList measure={name === 'history'} />
    case 'bounds':
      return <BoundedMenu />
    case 'end':
    case 'end-rtl':
      return (
        <div dir={name === 'end' ? 'ltr' : 'rtl'} style={{ position: 'fixed', bottom: 10, left: 300 }}>
          <P.Popover trigger="Align" align="end">
            <div style={{ width: 170 }}>Panel</div>
          </P.Popover>
        </div>
      )
    case 'initial':
      return (
        <P.Dialog title="Parent" defaultOpen>
          <P.Dialog title="Child" defaultOpen>
            <button>Ready</button>
          </P.Dialog>
        </P.Dialog>
      )
    case 'forced':
      return <Forced />
    case 'keys':
      return (
        <P.Select.List
          label="Files"
          multiple
          searchable={false}
          options={Array.from({ length: 50 }, (_, i) => ({
            label: 'file'.repeat(30) + i,
            value: String(i),
            disabled: i === 49,
          }))}
          onChange={log}
        />
      )
    case 'reader':
      return <Reader />
    case 'five':
      return <Reader size={5} />
    case 'six':
      return <Reader size={6} />
    case 'legacy':
      return <Legacy />
    case 'ray':
      return <Ray />
    case 'link':
      return (
        <div
          style={{
            height: 42,
            overflow: 'hidden',
            position: 'fixed',
            bottom: 4,
            right: 0,
            transform: 'translateZ(0)',
          }}
        >
          <P.Dropdown trigger="Profile" items={options} onChange={log} />
        </div>
      )
    case 'rover':
      return (
        <P.Dialog
          placement="left"
          swipeToClose
          title="Workbench"
          defaultOpen
          style={{ '--pd-safe-top': '14px' } as React.CSSProperties}
          onOpenChange={(_, info) => log(info.reason)}
        >
          <div data-pd-no-swipe="">Terminal</div>
          <div style={{ height: 1500 }}>Scroll</div>
        </P.Dialog>
      )
    case 'guard':
      return (
        <P.Dialog
          title="Changes"
          defaultOpen
          beforeClose={(reason) => {
            log(reason)
            return new Promise<boolean>((resolve) => {
              window.answer = resolve
            })
          }}
        >
          Draft
        </P.Dialog>
      )
    case 'nested':
      return (
        <P.Dialog title="Parent" defaultOpen>
          <P.Dialog.Root>
            <P.Dialog.Trigger>Child</P.Dialog.Trigger>
            <P.Dialog.Content>
              <P.Dialog.Title>Nested</P.Dialog.Title>
              <P.Popover trigger="Popover">
                <button>Inside</button>
              </P.Popover>
            </P.Dialog.Content>
          </P.Dialog.Root>
        </P.Dialog>
      )
    case 'confirm':
      return (
        <P.Dialog.Confirm
          title="Confirm"
          danger
          defaultOpen
          onConfirm={async () => {
            log('submit')
            if (
              !(await new Promise<boolean>((resolve) => {
                window.answer = resolve
              }))
            )
              throw Error('retry')
          }}
        />
      )
    case 'form':
      return <Form />
    case 'toast':
      return <Toast />
    default:
      return null
  }
}
export const root = createRoot(document.querySelector('main')!)
window.show = (name) => {
  window.events = []
  root.render(
    <P.PrismProvider key={name} mode="light" locale="en-US">
      <Sample name={name} />
    </P.PrismProvider>,
  )
}
