import { useState } from 'react'
import { createPortal } from 'react-dom'
import Dashboard from '../../templates/dashboard/src/App'
import { presets } from '../../packages/react/dist/presets.js'
import * as P from '../../packages/react/dist/index.js'
import { useSegmented } from '../../packages/headless/dist/index.js'
const note = (x) => window.log.push(x)
const opts = ['a', 'b', 'c'].map((value) => ({ value, label: value }))
function Seg() {
  const { props } = useSegmented({ options: opts })
  return (
    <div role="radiogroup">
      <button>extra</button>
      {opts.map((x) => (
        <button key={x.value} {...props(x)}>
          {x.label}
        </button>
      ))}
    </div>
  )
}
const prefs = [
  {
    read: () => ({ mode: 'dark' }),
    write: () =>
      new Promise((resolve, reject) => {
        window.finish = () => reject(Error('late'))
      }),
  },
  {
    read: () => null,
    write: () =>
      new Promise((resolve) => {
        window.finish = resolve
      }),
  },
  { read: () => Promise.reject(Error('broken')), write: () => {} },
]
function Stores() {
  const [idx, set] = useState(0)
  const state = P.usePreferences(prefs[idx], { mode: 'light', density: 'default', motion: 'system' })
  window.store = set
  window.save = () => {
    state.update({ ...state.value, mode: 'dark' }).then(() => note('wrote'))
  }
  return (
    <output>
      {state.value.mode}:{String(state.error ?? '')}
    </output>
  )
}
function Reset() {
  const [round, set] = useState(0)
  const [count, add] = useState(0)
  window.reset = () => {
    set((v) => v + 1)
    add(0)
  }
  return (
    <P.InfiniteScroll
      resetKey={round}
      hasMore={count < 3}
      onLoad={async () => {
        note(round)
        add((n) => n + 1)
      }}
    >
      <div style={{ height: count * 25 }} />
    </P.InfiniteScroll>
  )
}
export function Enhanced({ name }) {
  const [flag, set] = useState(false)
  const [items, update] = useState(Array.from({ length: 200 }, (_, i) => 100 + i))
  window.toggle = set
  if (name === 'actions')
    return (
      <>
        <P.Tag onClick={() => note('tag')} onRemove={() => note('remove')}>
          Label
        </P.Tag>
        <P.Card onClick={() => note('card')} onDismiss={() => note('dismiss')}>
          Card
        </P.Card>
        <P.SpeedDial trigger="Actions" items={opts} onChange={note} />
        <P.Pagination page={9} total={flag ? 0 : 3} onChange={note} />
      </>
    )
  if (name === 'rating') return <P.Rating onChange={note} />
  if (name === 'async-segmented')
    return <P.Segmented aria-label="mode" options={flag ? opts : []} onChange={note} />
  if (name === 'slides')
    return (
      <P.PrismProvider motion={flag ? 'reduced' : 'system'}>
        <P.Steps items={['draft', 'review', 'release']} current={1} status="error" />
        <P.Carousel items={['First', 'Second', 'Third']} autoPlay interval={1000} />
      </P.PrismProvider>
    )
  if (name === 'disabled-list')
    return <P.Select.List label="disabled" options={opts} open disabled onOpenChange={note} />
  if (name === 'pending')
    return (
      <>
        <P.Button loading={flag}>保存草稿</P.Button>
        <P.Button loading={flag} icon={<span style={{ width: 26 }}>+</span>}>
          继续
        </P.Button>
        <P.Avatar alt="王小明" src="data:image/png;base64,AAAA" onError={() => note('failed')} />
      </>
    )
  if (name === 'dashboard') return <Dashboard />
  if (name === 'shrink')
    return (
      <P.Table
        stickyHeader={!flag}
        rows={(flag ? items.slice(0, 1) : items.slice(0, 6)).map((id) => ({ id }))}
        columns={[{ key: 'id', title: 'ID' }]}
        rowKey={(r) => String(r.id)}
        pagination={{ pageSize: 2 }}
      />
    )
  if (name === 'branches')
    return (
      <>
        <P.TreeSelect
          label="tree"
          value="dup"
          items={[
            {
              value: 'dup',
              label: 'Engineering',
              children: [
                { value: 'dup', label: 'Field' },
                { value: 'l', label: 'Leaf' },
              ],
            },
          ]}
        />
        <P.Cascader
          items={opts.map((o) => ({ ...o, children: [{ value: 'child', label: o.label + '-child' }] }))}
        />
      </>
    )
  if (name === 'compact')
    return (
      <P.Flex compact vertical={flag} style={{ gap: 12, columnGap: 15 }}>
        <P.Button>left</P.Button>
        <P.Input clearable type="password" />
        <P.Button>right</P.Button>
      </P.Flex>
    )
  if (name === 'edge')
    return (
      <>
        <P.Dropdown triggerMode="contextMenu" trigger="context" items={opts} />
        <P.Toast duration={flag ? NaN : Infinity}>note</P.Toast>
      </>
    )
  if (name === 'disabled')
    return (
      <P.Select.List
        label="tags"
        tags
        multiple
        options={[
          { value: 'opt1', label: 'Alpha', disabled: true },
          { value: 'opt2', label: 'Blue' },
        ]}
        tokenSeparators={[',']}
        onChange={note}
      />
    )
  if (name === 'mentions')
    return (
      <P.Mentions
        users={['Alice', 'Bob']}
        value={flag || 'hi @a friend'}
        onChange={(v) => {
          set(v)
          note(v)
        }}
      />
    )
  if (name === 'shadow') return <Shadow />
  if (name === 'borders')
    return Object.entries(presets).flatMap(([key, config]) =>
      ['light', 'dark'].map((mode) => (
        <P.PrismProvider key={key + mode} className="case" config={config} mode={mode}>
          <P.Input variant="outlined" />
          <P.Button color="default" variant="outlined">
            Go
          </P.Button>
          <P.Checkbox />
        </P.PrismProvider>
      )),
    )
  if (name === 'reset-inputs')
    return (
      <P.Form>
        <input id="draft" />
        <P.Checkbox.Group options={opts} name="options" defaultValue={[flag ? 'b' : 'a']} />
        <P.DatePicker.Range defaultValue={[flag ? '2026-01-05' : '2026-01-01', '2026-01-09']} />
      </P.Form>
    )
  if (name === 'fixed')
    return (
      <P.Table
        id="ledger"
        variant="striped"
        stickyHeader
        style={{ width: 560, maxHeight: 210 }}
        onSelect={note}
        selected={['3']}
        expandedRowRender={() => 'details'}
        rows={Array.from({ length: 12 }, (_, i) => ({
          id: String(i + 1),
          a: 'Apple',
          b: 'Blue',
          c: 'Free',
          d: 'End',
        }))}
        rowKey={(row) => row.id}
        columns={[
          { key: 'a', title: 'first', fixed: 'start', width: 100 },
          { key: 'b', title: 'second', fixed: 'start', width: 100 },
          { key: 'c', title: 'middle', width: 700 },
          { key: 'd', title: 'last', fixed: 'end', width: 100 },
        ]}
      />
    )
  if (name === 'rules' || name === 'submit-list')
    return (
      <P.Form
        validateOn={name === 'rules' ? 'change' : 'submit'}
        rules={{
          group: (data) => (data.has('group') ? '' : 'Choose'),
          title: (data) => (data.has('contacts[1]') ? 'Too many' : ''),
        }}
      >
        <P.Form.Item label="Group">
          <P.Checkbox.Group name="group" options={opts} />
        </P.Form.Item>
        <P.Form.Item label="Title">
          <input name="title" />
        </P.Form.Item>
        <P.Form.List name="contacts">
          {(fields, actions) => {
            window.listActions = actions
            return fields.map((row) => (
              <input key={row.key} name={row.name} defaultValue={'row-' + row.key} />
            ))
          }}
        </P.Form.List>
        <button>submit</button>
      </P.Form>
    )
  if (name === 'sort-query')
    return (
      <P.Select.List
        label="find"
        options={opts}
        filterSort={(a, b, q) => {
          if (q) note(q)
          return a.value.localeCompare(b.value)
        }}
      />
    )
  if (name === 'observers')
    return (
      <P.InfiniteScroll hasMore onLoad={async () => {}}>
        <div style={{ height: 3000 }}>{String(flag)}</div>
      </P.InfiniteScroll>
    )
  if (name === 'far-year') return <P.DatePicker picker="year" defaultValue="9999" />
  if (name === 'shades')
    return (
      <P.ColorPicker
        gradient
        defaultValue="#FF0000"
        presets={['#FF0000', 'linear-gradient(90deg, #ff0000, #0000ff)']}
      />
    )
  if (name === 'padded')
    return (
      <>
        <style>
          {'[data-slot=viewport]{padding:12px;border:8px solid transparent;box-sizing:border-box}'}
        </style>
        <P.VirtualList
          items={items}
          itemKey={(n) => n}
          itemHeight={40}
          height={200}
          followOutput
          renderItem={(n) => String(n)}
        />
        <button onClick={() => update([...items, items.at(-1) + 1])}>append</button>
      </>
    )
  if (name === 'theme')
    return (
      <P.PrismProvider
        mode="light"
        fontSize={22}
        accent="#ff0000"
        density="compact"
        config={{ version: 1, variables: { radius: 2, height: 50, gap: 20 } }}
      >
        <P.Button>test</P.Button>
      </P.PrismProvider>
    )
  if (name === 'stores') return <Stores />
  if (name === 'reset') return <Reset />
  if (name === 'nested')
    return (
      <P.Dialog.Root
        defaultOpen
        beforeClose={() => {
          note('refused')
          return false
        }}
      >
        <P.Dialog.Content
          aria-labelledby="custom"
          onClick={() => note('clicked')}
          onClose={() => note('outer-close')}
          onCancel={(e) => {
            e.preventDefault()
            note('cancel')
          }}
        >
          <h2 id="custom">Outer</h2>
          <P.Dialog.Root
            defaultOpen
            beforeClose={() =>
              new Promise((resolve) => {
                window.resolve = resolve
              })
            }
          >
            <P.Dialog.Content aria-label="inner" onClose={() => note('inner-close')}>
              <button>inner</button>
            </P.Dialog.Content>
          </P.Dialog.Root>
        </P.Dialog.Content>
      </P.Dialog.Root>
    )
  if (name === 'cancel')
    return (
      <P.Dialog defaultOpen title="dialog">
        <P.Popover
          trigger="trigger"
          onEscapeKeyDown={(e) => {
            note(e.key)
            e.preventDefault()
          }}
        >
          child
        </P.Popover>
      </P.Dialog>
    )
  if (name === 'bounds') return <P.Select.List viewportPadding={40} label="Test" options={opts} />
  if (name === 'ancestor')
    return (
      <dialog id="parent">
        <dialog id="child">
          <P.Popover trigger="open" onOpenChange={note}>
            panel
          </P.Popover>
        </dialog>
      </dialog>
    )
  if (name === 'focus')
    return (
      <>
        <P.SpeedDial trigger="dial" items={opts} />
        <input id="other" />
        <Seg />
        <P.Tooltip label="info">
          <button>hint</button>
        </P.Tooltip>
      </>
    )
  if (name === 'upload' || name === 'wildcard')
    return (
      <P.Upload
        drop
        accept={name === 'wildcard' ? '*/*' : '.png,image/jpeg'}
        multiple
        onFiles={(files) => note(files.map((f) => f.name))}
      />
    )
  if (name === 'form')
    return (
      <P.Form
        validate={(d) => ({ choice: d.get('choice') ? '' : 'required' })}
        onValid={(data) => note([...data.entries()])}
      >
        <input type="radio" name="choice" disabled />
        <input id="first" type="radio" name="choice" value="first" />
        <P.Form.List name="rows">
          {(fields, { add, remove }) => (
            <>
              {fields.map((f) => (
                <div key={f.key}>
                  <input name={f.name + '.title'} />
                  <button type="button" onClick={() => remove(f.index)}>
                    remove
                  </button>
                </div>
              ))}
              <button type="button" onClick={add}>
                add
              </button>
            </>
          )}
        </P.Form.List>
        <P.Form.Watch>{(d) => <output>{d.get('rows[0].title')}</output>}</P.Form.Watch>
        <button>send</button>
      </P.Form>
    )
  if (name === 'group')
    return (
      <P.Checkbox.Group
        selectAll="all"
        options={[{ ...opts[0], disabled: true }, opts[1], opts[2]]}
        defaultValue={['a', 'b']}
        onChange={note}
      />
    )
  if (name === 'tags')
    return (
      <P.Select.List
        label="tags"
        options={opts}
        multiple
        tokenSeparators={[',']}
        tags
        maxCount={3}
        onChange={note}
        filterSort={(a, b) => b.value.localeCompare(a.value)}
      />
    )
  if (name === 'long')
    return (
      <P.Select.List
        label="long"
        searchable={false}
        virtual
        options={Array.from({ length: 10000 }, (_, i) => ({ value: String(i), label: 'Option ' + i }))}
        onChange={note}
      />
    )
  if (name === 'table') {
    const cols = [
      { key: 'id', title: 'ID', sort: (a, b) => a.id - b.id, fixed: 'start' },
      { key: 'value', title: 'Value', filters: [{ value: 'b', label: 'B' }] },
    ]
    return (
      <P.Table
        className="grid"
        id="orders"
        aria-label="Orders"
        style={{ maxHeight: 280 }}
        rows={[
          { id: 3, value: 'a' },
          { id: 1, value: 'b' },
          { id: 2, value: 'b' },
        ]}
        columns={flag === 'hide' ? cols.slice(0, 1) : flag ? cols.reverse() : cols}
        rowKey={(r) => String(r.id)}
        stickyHeader
        pagination={{ pageSize: 2 }}
        expandedRowRender={(r) => 'row ' + r.id}
        onChange={note}
      />
    )
  }
  if (name === 'dates')
    return (
      <>
        <P.DatePicker picker="month" defaultValue="2025-04" />
        <P.DatePicker picker="year" defaultValue="2024" />
        <P.DatePicker picker="week" defaultValue="2025-W01" />
        <P.DatePicker
          format="DD/MM/YYYY"
          defaultValue="01/03/2026"
          disabledDate={(v) => v.endsWith('-02')}
        />
        <P.TimePicker max="20:00:30" />
        <P.DatePicker.Range defaultValue={['2026-01-02', '2026-01-04']} />
      </>
    )
  if (name === 'color')
    return <P.ColorPicker defaultValue="#112233" presets={['#123456']} gradient alpha />
  if (name === 'chat') {
    window.prepend = () => update((old) => [...Array.from({ length: 50 }, (_, i) => i), ...old])
    window.append = () => update((old) => [...old, old.at(-1) + 1])
    return (
      <P.VirtualList
        items={items}
        itemKey={(n) => n}
        height={200}
        itemHeight={40}
        followOutput
        renderItem={(n) => <input data-id={n} />}
      />
    )
  }
  return null
}

function Shadow() {
  const [root, attach] = useState(null)
  return (
    <dialog id="shadow-parent" open>
      <div
        ref={(el) => {
          if (el) attach(el.shadowRoot ?? el.attachShadow({ mode: 'open' }))
        }}
      />
      {root &&
        createPortal(
          <P.Popover trigger="shadow" defaultOpen>
            inside
          </P.Popover>,
          root,
        )}
    </dialog>
  )
}
