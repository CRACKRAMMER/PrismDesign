import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as ui from '../packages/react/dist/index.js'
import { diffColumns } from '../packages/react/dist/line-diff.js'
import { launchBrowser } from './browser.mjs'

test('native controls keep their base class, consumer classes and documented slots', () => {
  for (const name of ['Button', 'Input', 'Textarea', 'Select', 'Switch']) {
    const render = (props) => renderToStaticMarkup(h(ui[name], props))
    const classes = (props) =>
      render(props)
        .match(/class="([^"]+)"/)[1]
        .trim()
        .split(/\s+/)
    const base = classes({})
    assert.equal(base.length, 1)
    assert.deepEqual(classes({ className: undefined }), base)
    assert.deepEqual(classes({ className: '' }), base)
    assert.deepEqual(classes({ className: 'app small' }), [...base, 'app', 'small'])
    assert.ok(render({}).includes('data-slot="' + name.toLowerCase() + '"'))
  }
})

test('theme scope, public tokens and native choice slots remain available', async () => {
  for (const mode of ['light', 'dark', 'system']) {
    const css = readFileSync('packages/react/dist/styles.css', 'utf8')
    for (const token of [
      'h',
      'gap',
      'radius',
      'font-size',
      'text',
      'muted',
      'border',
      'canvas',
      'surface',
      'accent',
      'on-accent',
    ]) {
      assert.ok(css.includes('--pd-' + token + ':'), mode + ' ' + token)
    }
    const html = renderToStaticMarkup(
      h(
        ui.PrismProvider,
        { mode, density: 'compact', motion: 'reduced' },
        h(ui.Checkbox, { className: 'host' }),
        h(ui.Radio, { className: 'host' }),
      ),
    )
    for (const [attr, value] of Object.entries({
      mode,
      density: 'compact',
      motion: 'reduced',
    }))
      assert.ok(html.includes('data-pd-' + attr + '="' + value + '"'))
    for (const slot of ['checkbox', 'radio']) assert.ok(html.includes('data-slot="' + slot + '"'))
    assert.equal(html.match(/class="[^" ]+ host"/g)?.length, 2)
  }
})

test('DiffViewer aligns insertions, deletions, replacements, duplicates and empty lines', () => {
  for (const [before, after, left, right] of [
    ['A\nB\nC', 'X\nA\nB\nC', '\n  A\n  B\n  C', '+ X\n  A\n  B\n  C'],
    ['A\nB\nC', 'A\nC', '  A\n- B\n  C', '  A\n\n  C'],
    ['A\nA\nB', 'A\nB', '  A\n- A\n  B', '  A\n\n  B'],
    ['A\nB\nA', 'X\nB\nZ', '- A\n  B\n- A', '+ X\n  B\n+ Z'],
    ['一\r\n\r\n二', '一\n\n二', '  一\n  \n  二', '  一\n  \n  二'],
    ['', 'new', '', '+ new'],
    ['old', '', '- old', ''],
    ['', '', '', ''],
    ['a', 'a\n', '  a\n', '  a\n+ '],
  ]) {
    const html = renderToStaticMarkup(h(ui.DiffViewer, { before, after }))
    assert.deepEqual(
      [...html.matchAll(/<code>(.*?)<\/code>/gs)].map((x) => x[1]),
      [left, right],
    )
  }
})

// Independent small full-matrix oracle for ambiguous repeated-line alignments.
test('a shortest edit script reconstructs both inputs for every binary sequence up to four lines', () => {
  const cases = Array.from({ length: 31 }, (_, n) => (n + 1).toString(2).slice(1).split(''))
  for (const a of cases)
    for (const b of cases) {
      const dp = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0))
      a.forEach((x, i) =>
        b.forEach((y, j) => {
          dp[i + 1][j + 1] = x === y ? dp[i][j] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
        }),
      )
      const [l, r] = diffColumns(a.join('\n'), b.join('\n')).map((s) => s.split('\n'))
      assert.equal(l.length, r.length)
      assert.deepEqual(
        l.filter(Boolean).map((x) => x.slice(2)),
        a,
      )
      assert.deepEqual(
        r.filter(Boolean).map((x) => x.slice(2)),
        b,
      )
      assert.equal(l.filter((x) => x.startsWith('  ')).length, dp[a.length][b.length])
      for (let i = 0; i < l.length; i++)
        if (l[i].startsWith('  ') || r[i].startsWith('  ')) assert.equal(l[i], r[i])
    }
})

test('production controls preserve ref, keyboard, event counts, disabled state and CSS overrides', async (t) => {
  const browser = await launchBrowser()
  t.after(() => browser.close())
  const page = await browser.newPage()
  page.setDefaultTimeout(4000)
  const client = await build({
    stdin: {
      resolveDir: process.cwd(),
      loader: 'tsx',
      contents: `
      import {createRoot} from 'react-dom/client'
      import {PrismProvider, Button, Input, Switch, Select, Textarea, Segmented} from './packages/react/dist/index.js'
      const calls=window.calls=[], refs=window.refs={}
      const props=id=>({ref:node=>{refs[id]=node},className:'host',onChange:e=>calls.push(id)})
      createRoot(document.querySelector('main')).render(
        <PrismProvider className="pilot" mode="light">
          <Button {...props('button')} preset="primary" size="small" onClick={()=>calls.push('click')}>Save</Button>
          <Input {...props('input')}/>
          <Textarea {...props('textarea')}/>
          <Select {...props('select')}><option>A</option><option>B</option></Select>
          <Switch {...props('switch')} label="Network" />
          <Switch disabled label="Offline" onChange={()=>calls.push('disabled')}/>
          <Button loading onClick={()=>calls.push('busy')}>Busy</Button>
          <Segmented aria-label="Options" onChange={v=>calls.push(v)} options={[
            {value:'one',label:'One'}, {value:'two',label:'Two',disabled:true}, {value:'three',label:'Three'}
          ]}/>
        </PrismProvider>)
    `,
    },
    jsx: 'automatic',
    bundle: true,
    write: false,
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  const css = readFileSync('packages/react/dist/styles.css', 'utf8')
  assert.match(css, /@layer pd\.base,\s*pd\.theme,\s*pd\.component,\s*pd\.override;/)
  await page.setContent(
    '<style>' +
      css +
      '@layer pd.override { .pilot { --pd-h: 42px; --pd-radius: 3px; --pd-accent: #123456 } .pilot [data-slot="button"][data-preset="primary"][data-size="small"]{min-height:25px;padding:0 4px;line-height:1.2} }</style><main></main>',
  )
  await page.addScriptTag({ content: client.outputFiles[0].text })
  await page.getByRole('button', { name: 'Save' }).waitFor()
  for (const slot of ['input', 'textarea', 'select', 'switch', 'button']) {
    const [tag, focused, matches] = await page.evaluate((id) => {
      const node = window.refs[id]
      node.focus()
      return [
        node.tagName,
        document.activeElement === node,
        node.matches('.host[data-slot="' + id + '"]'),
      ]
    }, slot)
    assert.deepEqual(
      [tag, focused, matches],
      [slot === 'switch' ? 'INPUT' : slot.toUpperCase(), true, true],
    )
  }
  assert.deepEqual(
    await page.locator('button.host').evaluate((node) => {
      const css = getComputedStyle(node)
      return [node.offsetHeight, css.borderRadius, css.backgroundColor]
    }),
    [25, '3px', 'rgb(18, 52, 86)'],
  )
  for (const slot of ['input', 'textarea', 'select']) {
    assert.equal(
      await page
        .locator(slot + '.host')
        .first()
        .evaluate((node) => getComputedStyle(node).minHeight),
      '42px',
    )
  }
  await page.keyboard.press('Enter')
  await page.getByRole('textbox').first().fill('x')
  await page.locator('textarea').fill('y')
  await page.locator('select').selectOption({ label: 'B' })
  await page.getByText('Network').click()
  const toggle = page.getByRole('switch', { name: 'Network' })
  assert.ok(await toggle.isChecked())
  await toggle.press('Space')
  assert.ok(!(await toggle.isChecked()))
  await page.getByText('Offline').click({ force: true })
  assert.ok(await page.getByRole('switch', { name: 'Offline' }).isDisabled())
  const busy = page.getByRole('button', { name: 'Busy' })
  assert.ok(await busy.isDisabled())
  assert.equal(await busy.getAttribute('aria-busy'), 'true')
  await busy.evaluate((node) => node.click())
  await page.getByRole('radio', { name: 'One' }).press('ArrowRight')
  assert.equal(
    await page.locator('[data-slot=segmented] [data-state=selected]:focus').innerText(),
    'Three',
  )
  assert.deepEqual(await page.evaluate(() => window.calls), [
    'click',
    'input',
    'textarea',
    'select',
    'switch',
    'switch',
    'three',
  ])
})

test('public roots, slots and layer order are stable in individual stylesheets', () => {
  for (const id of ['Checkbox', 'Slider', 'Textarea', 'Form', 'Tag', 'Card']) {
    const html = renderToStaticMarkup(h(ui[id], {}))
    assert.match(html, new RegExp('data-pd-component="' + id + '"'))
    assert.match(html, new RegExp('data-slot="' + id.toLowerCase() + '"'))
  }
  const full = readFileSync('packages/react/dist/styles.css', 'utf8')
  for (const id of [...Object.keys(ui.fields), 'FloatingPanel']) {
    const slug = id
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .toLowerCase()
    const css = readFileSync('packages/react/dist/' + slug + '.css', 'utf8')
    assert.ok(css.length < full.length, id)
    assert.match(css, /@layer pd.base, pd.theme, pd.component, pd.override;/)
  }
  const button = readFileSync('packages/react/dist/button.css', 'utf8')
  assert.match(button, /\.ui_button/)
  assert.doesNotMatch(button, /\.ui_calendar|\.ui_virtualViewport|data-pd-component=Skeleton/)
})
test('v1 workshop snapshots match the typed package and explicit overrides win', async () => {
  const { presets, styles } = await import('../packages/react/dist/presets.js')
  assert.deepEqual(styles, ['core', 'glass', 'material', 'fluent', 'paper', 'mono'])
  for (const name of styles) {
    const data = JSON.parse(readFileSync('packages/tokens/dist/presets/' + name + '.json', 'utf8'))
    assert.equal(data.version, 1)
    assert.deepEqual(ui.parseConfig(data), presets[name])
    const html = renderToStaticMarkup(
      h(ui.PrismProvider, { config: data }, h(ui.Button, { preset: 'primary', variant: 'link' }, 'x')),
    )
    assert.match(html, /data-variant="link"/)
  }
  assert.throws(
    () => ui.parseConfig({ version: 1, components: { Button: { defaults: { variant: 'bad' } } } }),
    /components.Button.defaults.variant/,
  )
})
