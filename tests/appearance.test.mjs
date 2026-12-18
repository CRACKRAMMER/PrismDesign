import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import * as P from '../packages/react/dist/index.js'

const config = {
  version: 1,
  components: {
    Button: {
      defaults: { size: 'large', shape: 'round' },
      presets: { download: { variant: 'filled', color: 'success' } },
    },
  },
}
const show = (...kids) => render(h(P.PrismProvider, { config }, ...kids))
test('explicit fields override the preset independently and preserve form behavior', () => {
  const html = show(
    h(
      P.Button,
      {
        preset: 'download',
        variant: 'outlined',
        type: 'submit',
        disabled: true,
        icon: 'icon',
        iconPlacement: 'end',
      },
      'Save',
    ),
  )
  for (const part of [
    'data-preset="download"',
    'data-size="large"',
    'data-shape="round"',
    'data-color="success"',
    'data-variant="outlined"',
    'type="submit"',
    'disabled=""',
    'Saveicon',
  ])
    assert.ok(html.includes(part), part)
  const fallback = show(h(P.Button, { preset: 'removed', size: 'small', type: 'reset' }))
  assert.doesNotMatch(fallback, /data-preset/)
  assert.match(fallback, /data-size="small"/)
  assert.match(fallback, /data-shape="round"/)
  assert.match(fallback, /type="reset"/)
})
test('config rejects legacy files, actions, unknown fields and built-in overrides', () => {
  assert.deepEqual(P.parseConfig(config), config)
  for (const presets of [
    { primary: { size: 'small' } },
    { download: { onClick: true } },
    { download: { type: 'submit' } },
    { download: { icon: 'x' } },
    { download: { size: 'sm' } },
    { constructor: {} },
  ]) {
    assert.throws(
      () => P.parseConfig({ version: 1, components: { Button: { presets } } }),
      /components.Button.presets/,
    )
  }
  assert.throws(() => P.parseConfig({ design: 'core' }), /version/)
  assert.throws(
    () => P.parseConfig({ version: 1, variables: { light: { accent: 'bad' } } }),
    /variables.light.accent/,
  )
  assert.deepEqual(
    P.inspectConfig({ version: 1, variables: { fontSize: 18, gap: -1 } }).config.variables,
    { fontSize: 18 },
  )
})
test('personalization respects application scope and recovers field by field', () => {
  const old = { mode: 'dark', design: 'glass', accent: '#334455', density: 'oops', fontSize: 18 }
  assert.deepEqual(P.preferences(old, P.defaults, ['mode']), { ...P.defaults, mode: 'dark' })
  assert.deepEqual(P.preferences(old), { ...P.defaults, mode: 'dark', accent: '#334455', fontSize: 18 })
})
test('public children inherit project defaults, internal pagination buttons stay independent', () => {
  const html = show(
    h(P.Card, null, h(P.Button, null, 'Save')),
    h(P.Pagination, { total: 40, page: 1, pageSize: 10, onChange() {} }),
  )
  assert.equal(html.match(/data-size="large"/g)?.length, 1)
  assert.ok(html.includes('data-size="medium"'))
})

test('both select controls share defaults while composed controls retain their own dimensions', () => {
  const options = [{ value: 'a', label: 'A' }]
  const config = {
    version: 1,
    components: {
      Select: { defaults: { variant: 'underline', size: 'large' } },
      Input: { defaults: { size: 'small' } },
      Card: { defaults: { surface: 'glass' } },
      Checkbox: { defaults: { shape: 'round', color: 'danger' } },
    },
  }
  const html = render(
    h(
      P.PrismProvider,
      { config },
      h(P.Select, { options, htmlSize: 2 }),
      h(P.Select.List, { options, label: 'Test' }),
      h(P.TreeSelect, { items: options, label: 'Other' }),
      h(P.Card, null, h(P.Input, { htmlSize: 12 }), h(P.Checkbox, { wrapLabel: false })),
      h(P.Input, { type: 'password' }),
    ),
  )
  assert.equal(html.match(/data-variant="underline"/g)?.length, 2)
  assert.equal(html.match(/data-size="large"/g)?.length, 2)
  assert.equal(html.match(/data-size="small"/g)?.length, 2)
  for (const part of [
    'data-slot="card"',
    'data-surface="glass"',
    'data-shape="round"',
    'size="12"',
    'size="2"',
    'data-color="danger"',
  ])
    assert.ok(html.includes(part), part)
})

test('editor completion offers built-ins and project presets only on their component', async () => {
  const { default: ts } = await import('typescript')
  const { resolve } = await import('node:path')
  const file = resolve('apps/docs/src/__completion_probe.tsx')
  const input = `import {Button,Input} from '@crackrammer/prism-design-react'
 declare global {interface PrismDesignColors{brand:true} interface PrismDesignPresets {Button:'download'|'toolbar'}}
 const save=<Button preset=""/>
 const color=<Button color=""/>
 const field=<Input preset=""/>`
  const options = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
  }
  const service = ts.createLanguageService({
    ...ts.sys,
    useCaseSensitiveFileNames: () => ts.sys.useCaseSensitiveFileNames,
    getCompilationSettings: () => options,
    getScriptFileNames: () => [file],
    getScriptVersion: () => '1',
    getScriptSnapshot: (name) => {
      const body = name === file ? input : ts.sys.readFile(name)
      return body === undefined ? undefined : ts.ScriptSnapshot.fromString(body)
    },
    getCurrentDirectory: () => process.cwd(),
    getDefaultLibFileName: ts.getDefaultLibFilePath,
  })
  try {
    const names = service
      .getCompletionsAtPosition(file, input.indexOf('""') + 1, {})
      .entries.map((e) => e.name)
    assert.deepEqual(names.sort(), ['danger', 'download', 'primary', 'secondary', 'toolbar'])
    const tones = service
      .getCompletionsAtPosition(file, input.indexOf('color=""') + 7, {})
      .entries.map((e) => e.name)
    assert.ok(tones.includes('brand') && tones.includes('purple'))
    assert.ok(
      !service
        .getCompletionsAtPosition(file, input.lastIndexOf('""') + 1, {})
        ?.entries.some((e) => e.name === 'download'),
    )
  } finally {
    service.dispose()
  }
})

test('named colors, palette and literal values share the same rendering and validation', () => {
  const brand = { light: '#7c3aed', dark: '#c7a6ff' }
  const config = P.parseConfig({
    version: 1,
    components: { Button: { defaults: { color: 'brand' } } },
    colors: { brand },
  })
  const html = render(
    h(
      P.PrismProvider,
      { config },
      h(P.Button, { style: { margin: 3 } }),
      h(P.Tag, { color: 'purple' }),
      h(P.Switch, { color: '#123456' }),
    ),
  )
  assert.equal(html.match(/--pd-control-ink:light-dark\(#7c3aed, #c7a6ff\)/g)?.length, 2)
  assert.match(html, /margin:3px/)
  assert.match(html, /--pd-control-ink:#123456/)
  for (const colors of [
    { brand: { light: '#abc', dark: '#ffffff' } },
    { brand: { light: '#123456' } },
    { primary: brand },
    { purple: brand },
    { constructor: brand },
    { brand: { ...brand, hover: '#556677' } },
  ])
    assert.throws(() => P.parseConfig({ version: 1, colors }), /colors/)
  for (const color of ['brand', '#xyzxyz', '#fff', 'rgb(0,0,0)', 'toString'])
    assert.throws(
      () => P.parseConfig({ version: 1, components: { Tag: { defaults: { color } } } }),
      /Tag.defaults.color/,
    )
  assert.doesNotMatch(show(h(P.Button, { color: 'unknown' })), /unknown/)
})
