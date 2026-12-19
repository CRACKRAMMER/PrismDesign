import { Enhanced } from './enhanced'
import { createRoot } from 'react-dom/client'
import { useState, createRef } from 'react'
import * as P from '../../packages/react/dist/index.js'
import { router } from '../../packages/router/dist/index.js'
const root = createRoot(document.querySelector('main'))
window.show = (name) =>
  root.render(
    <P.PrismProvider>
      <Probe key={name} name={name} />
    </P.PrismProvider>,
  )
window.log = []
const note = (x) => window.log.push(x)
window.back = () => P.handleBack(document)
window.route = router()
window.route.connect(window)
const stable = P.browserStore()
function Pref() {
  const [key, set] = useState('first')
  const count = (window.renders = (window.renders || 0) + 1)
  // Limit a regressed effect to avoid hanging the browser.
  const state = P.usePreferences(count < 16 ? P.browserStore(key) : stable)
  return (
    <button id="pref" onClick={() => set('second')}>
      {state.value.mode}
    </button>
  )
}
function Pages({ stall }) {
  const [n, add] = useState(0)
  return (
    <P.ScrollArea style={{ height: 400 }}>
      <P.InfiniteScroll
        hasMore={n < 4}
        onLoad={async () => {
          note('load')
          if (!stall) add((v) => v + 1)
        }}
      >
        <div id="rows" style={{ height: 20 * n }}>
          {n}
        </div>
      </P.InfiniteScroll>
    </P.ScrollArea>
  )
}
function Probe({ name }) {
  const [flag, toggle] = useState(true)
  const [open, setOpen] = useState(true)
  if (name === 'pref') return <Pref />
  if (name === 'pages' || name === 'stall') return <Pages stall={name === 'stall'} />
  if (name === 'native')
    return (
      <P.Dialog
        title="Draft"
        defaultOpen
        beforeClose={(reason) => {
          note(reason)
          return new Promise((resolve) => (window.answer = resolve))
        }}
        onOpenChange={note}
      >
        <form method="dialog">
          <button id="submit">Go</button>
        </form>
        <form method="post">
          <button id="override" formMethod="dialog">
            Close
          </button>
        </form>
      </P.Dialog>
    )
  if (['Checkbox', 'Radio', 'Switch'].includes(name)) {
    const Choice = P[name]
    return (
      <>
        <Choice ref={(window.field ??= createRef())} wrapLabel={flag} id="check" />
        <button id="change" onClick={() => toggle(!flag)}>
          Wrap
        </button>
      </>
    )
  }
  if (name === 'submit')
    return (
      <P.Form onValid={(data) => note([...data])}>
        <P.Input name="title" defaultValue="draft" />
        <P.Button id="save" name="intent" value="save" type="submit">
          Save
        </P.Button>
      </P.Form>
    )
  if (name === 'confirm') {
    window.setOpen = setOpen
    return (
      <P.Dialog.Confirm
        open={open}
        onOpenChange={setOpen}
        title="Submit"
        confirmLabel="Save"
        onConfirm={() => new Promise((_, reject) => (window.reject = reject))}
        onConfirmError={() => note('failed')}
      />
    )
  }
  if (name === 'adornment')
    return (
      <P.Input
        defaultValue="main"
        id="primary"
        clearable
        onChange={(e) => note(e.target.value)}
        startAdornment={<P.Input id="prefix" defaultValue="prefix" />}
      />
    )
  if (name === 'conditional') {
    window.mount = toggle
    return (
      <P.Dialog.Root open={open} onOpenChange={setOpen}>
        {!flag && (
          <P.Dialog.Content>
            <P.Dialog.Title>Details</P.Dialog.Title>
          </P.Dialog.Content>
        )}
      </P.Dialog.Root>
    )
  }
  return <Enhanced name={name} />
}
