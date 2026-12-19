import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import * as ui from '../packages/react/dist/index.js'
import { createApp, store, service } from '../packages/framework/dist/index.js'
import { desktopWindow } from '../packages/tauri/dist/index.js'
test('inventory matches all public components', () => {
  const ids = Object.values(JSON.parse(readFileSync('packages/react/registry.json'))).flat()
  assert.deepEqual(Object.keys(ui.fields), ids)
  assert.equal(new Set(ids).size, ids.length)
  for (const id of ids) assert.equal(typeof ui[id], 'function', id)
})
test('SSR requests do not share preference or native services', async () => {
  await Promise.all(
    ['#2244cc', '#ff5577'].map(async (accent) => {
      const html = renderToString(
        h(
          ui.PrismProvider,
          { accent },
          h(ui.Button, null, '保存'),
          h(ui.Segmented, { options: [{ value: 'a', label: 'A' }], 'aria-label': '选择' }),
          h(ui.Dialog, { title: 'test' }),
        ),
      )
      assert.ok(html.includes('--pd-light-accent:' + accent))
      assert.ok(html.includes('保存'))
      assert.ok(html.includes('aria-checked="true"'))
    }),
  )
  assert.equal(await desktopWindow(), null)
  assert.equal(ui.preferences({ design: 'unknown', accent: 'bogus' }).design, undefined)
})
test('module cleanup covers partial startup and dependency order', async () => {
  const events = []
  const base = {
    id: 'a',
    provides: ['a'],
    setup(c) {
      events.push('a')
      c.provide('a', 1)
    },
    dispose() {
      events.push('-a')
    },
  }
  const failed = {
    id: 'b',
    provides: [],
    requires: ['a'],
    setup(c) {
      assert.equal(c.get('a'), 1)
      events.push('b')
      c.cleanup(() => events.push('-b'))
      throw Error('setup')
    },
  }
  await assert.rejects(createApp([failed, base]), /setup/)
  assert.deepEqual(events, ['a', 'b', '-b', '-a'])
  await assert.rejects(createApp([base, base]), /Duplicate/)
  await assert.rejects(createApp([{ ...base, requires: ['a'] }]), /cycle/)
  await assert.rejects(createApp([failed]), /requires/)
  const app = await createApp([service('state', store(0))])
  app.get('state').write(3)
  assert.equal(app.get('state').read(), 3)
  await app.dispose()
  await app.dispose()
  assert.throws(() => app.get('state'))
})
test('SSR preferences are validated; invalid cookies fall back', () => {
  const initial = ui.readPreferencesCookie(
    'locale=zh; pd-preferences=' +
      encodeURIComponent(JSON.stringify({ design: 'glass', density: 'comfortable', accent: 'garbage' })),
  )
  assert.equal(initial.design, undefined)
  assert.equal(initial.density, 'comfortable')
  assert.equal(initial.accent, undefined)
  assert.equal(ui.readPreferencesCookie('pd-preferences=%'), undefined)
})
test('update service rejects installation before checking and records completion', async () => {
  const { updater } = await import('../packages/updater/dist/index.js')
  let installed = 0
  const service = updater(async () => ({
    version: '1.1',
    install: async () => {
      installed++
    },
  }))
  await assert.rejects(service.install())
  assert.equal(await service.refresh(), '1.1')
  assert.equal(service.status.read(), 'available')
  await service.install()
  assert.equal(installed, 1)
  assert.equal(service.status.read(), 'installed')
})
test('web, Kotlin and Rust share palette and size tokens', () => {
  const rust = readFileSync('packages/tokens/dist/prism.rs', 'utf8')
  const kotlin = readFileSync('packages/tokens/dist/PrismTokens.kt', 'utf8')
  const colors = JSON.parse(readFileSync('packages/tokens/src/themes.json'))
  const metrics = JSON.parse(readFileSync('packages/tokens/src/metrics.json'))
  for (const name of Object.keys(colors)) {
    const css = readFileSync('packages/theme-' + name + '/dist/tokens.css', 'utf8')
    for (const [i, mode] of ['LIGHT', 'DARK'].entries()) {
      const id = name.toUpperCase() + '_' + mode + '_ACCENT',
        color = colors[name][i + 1].split(' ')[0]
      assert.ok(rust.includes(id + ': u32 = 0xff' + color))
      assert.ok(kotlin.includes(id + ' = 0xff' + color))
      assert.ok(css.includes('--pd-accent:var(--pd-' + mode.toLowerCase() + '-accent,#' + color + ')'))
    }
    assert.ok(
      css.includes(
        'var(--pd-base-height, ' +
          metrics.control.default +
          'px) + ' +
          (metrics.control.comfortable - metrics.control.default) +
          'px',
      ),
    )
  }
})

test('published UI loads without a Node process after React peers have loaded', async () => {
  const { execFileSync } = await import('node:child_process')
  execFileSync(process.execPath, [
    '--input-type=module',
    '-e',
    `
   import 'react'
   import 'react/jsx-runtime'
   import 'react-dom'
   const saved = globalThis.process
   try{
     delete globalThis.process
     const ui=await import('./packages/react/dist/index.js')
     if(!ui.Button)throw Error('Missing UI')
   }finally{globalThis.process=saved}
 `,
  ])
})
test('consumer build does not silently discard bare imports', async () => {
  const { build } = await import('esbuild')
  const result = await build({
    entryPoints: ['packages/react/dist/index.js'],
    write: false,
    format: 'esm',
    bundle: true,
    packages: 'external',
    logLevel: 'silent',
  })
  assert.deepEqual(
    result.warnings.filter((w) => w.id === 'ignored-bare-import'),
    [],
  )
})
test('a failed installation retries the existing checked update', async () => {
  const { updater } = await import('../packages/updater/dist/index.js')
  let attempts = 0
  const service = updater(async () => ({
    version: '2',
    install: async () => {
      if (++attempts === 1) throw Error('retry')
    },
  }))
  await service.refresh()
  await assert.rejects(service.install(), /retry/)
  await service.install()
  assert.equal(service.status.read(), 'installed')
})
