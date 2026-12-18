import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { preview } from 'vite'
import * as P from '../packages/react/dist/index.js'
import { launchBrowser } from './browser.mjs'

const names = Object.values(JSON.parse(readFileSync('packages/react/registry.json'))).flat()
const components = Object.fromEntries(
  names.map((id) => [
    id,
    {
      presets: {
        projectStyle: Object.fromEntries(
          Object.entries(P.fields[id]).map(([key, options]) => [
            key,
            key === 'color' ? 'brand' : options.find((v) => v !== P.baseline[id][key]),
          ]),
        ),
      },
    },
  ]),
)
const config = { version: 1, components, colors: { brand: { light: '#1637ba', dark: '#c7a6ff' } } }

test('catalog, API metadata, fallback values and preset validator cover the same components', () => {
  const api = JSON.parse(readFileSync('apps/docs/src/api.json'))
  assert.deepEqual(Object.keys(P.fields), names)
  assert.deepEqual(P.parseConfig(config), config)
  for (const id of names) {
    assert.ok(
      api[id].some((p) => p.name === 'preset'),
      id,
    )
    assert.ok(!api[id].some((p) => p.name === 'skin'), id)
    for (const [key, options] of Object.entries(P.fields[id])) {
      assert.ok(
        api[id].some((p) => p.name === key),
        id + '.' + key,
      )
      assert.ok(options.includes(P.baseline[id][key]), id + '.' + key)
    }
    assert.throws(() =>
      P.parseConfig({ version: 1, components: { [id]: { defaults: { onClick: 'save' } } } }),
    )
  }
  assert.equal(P.baseline.Button.variant, 'outlined')
})

test('composed components, range fields, dialog parts and nested controls resolve only their owner defaults', () => {
  const config = {
    version: 1,
    components: {
      DatePicker: { defaults: { size: 'large' } },
      Dialog: { defaults: { shape: 'round' } },
      Menu: { defaults: { variant: 'underline' } },
      Tabs: { defaults: { variant: 'solid' } },
      Tag: { defaults: { color: 'danger' } },
      Flex: { defaults: { spacing: 'none' } },
      Table: { defaults: { size: 'small' }, presets: { wide: { variant: 'striped', size: 'large' } } },
    },
  }
  const html = render(
    h(
      P.PrismProvider,
      { config },
      h(P.DatePicker.Range),
      h(P.Dialog.Confirm, { title: 'confirm', onConfirm() {} }),
      h(P.Tabs, { items: [] }),
      h(P.Upload, { drop: true }),
      h(P.Table, { rows: [], columns: [], rowKey: String, preset: 'wide', size: 'medium' }),
    ),
  )
  assert.doesNotMatch(
    html,
    /data-size="small"|data-surface="glass"|data-variant="underline"|data-color="danger"|data-spacing="none"| skin=/,
  )
  assert.match(html, /data-pd-component="Dialog"[^>]+data-shape="round"/)
  assert.match(html, /data-pd-component="Table"[^>]+data-size="medium"[^>]+data-variant="striped"/)
  assert.match(html, /data-pd-component="Tabs"[^>]+data-variant="solid"/)
  assert.equal(html.match(/<input[^>]+data-pd-component="DatePicker"[^>]+data-size="large"/g)?.length, 2)
})

test('studio previews project presets on all real owning parts, including open layers', async (t) => {
  const server = await preview({ root: 'apps/docs', preview: { port: 0, host: '127.0.0.1' } })
  t.after(() => server.close())
  const browser = await launchBrowser()
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(5000)
  await page.goto(server.resolvedUrls.local[0] + '#studio')
  await page.getByLabel('项目配置', { exact: true }).fill(JSON.stringify(config))
  await page.getByRole('button', { name: '应用配置' }).click()
  const select = page.getByLabel('配置组件', { exact: true })
  assert.equal(await select.locator('option').count(), names.length)
  for (const name of names) {
    await select.selectOption(name)
    const box = page.locator('[data-preview="' + name + '"]')
    await page.getByRole('button', { name: 'projectStyle', exact: true }).click()
    const modal = ['CommandPalette', 'Dialog'].includes(name)
    const popup = ['Popover', 'Dropdown', 'Tooltip'].includes(name)
    if (modal || ['Popover', 'Dropdown'].includes(name)) await box.getByRole('button').first().click()
    if (name === 'Tooltip') await box.locator('[tabindex]').focus()
    const node = page.locator('[data-pd-component="' + name + '"][data-preset=projectStyle]').first()
    await node.waitFor()
    const attrs = await node.evaluate((el) => ({ ...el.dataset }))
    for (const [key, value] of Object.entries(components[name].presets.projectStyle))
      assert.equal(attrs[key], value, name + '.' + key)
    if ('color' in P.fields[name]) {
      assert.match(
        await node.evaluate((el) => getComputedStyle(el).getPropertyValue('--pd-control-ink')),
        /#1637ba.*#c7a6ff/,
        name,
      )
    }
    if (modal || popup) {
      await page.keyboard.press('Escape')
      await node.waitFor({ state: 'hidden' })
    }
  }
  assert.deepEqual(errors, [])
})
