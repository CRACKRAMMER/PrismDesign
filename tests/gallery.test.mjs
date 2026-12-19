import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { launchBrowser } from './browser.mjs'

test('bilingual catalog, standalone examples, links, controls and phone layout', async (t) => {
  const server = await preview({ root: 'apps/docs', preview: { host: '127.0.0.1', port: 0 } })
  const b = await launchBrowser()
  t.after(async () => {
    await b.close()
    await server.close()
  })
  const base = server.resolvedUrls.local[0] + '#components/'
  const p = await b.newPage({
    viewport: { width: 1440, height: 940 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(4500)
  await p.goto(base + 'DatePicker')
  const entries = p.locator('#components-list a')
  await entries.first().waitFor()
  assert.equal(
    await entries.count(),
    Object.values(JSON.parse(readFileSync('packages/react/registry.json'))).flat().length,
  )
  assert.equal(
    await entries.locator('span').evaluateAll((es) => es.every((e) => e.textContent.trim())),
    true,
  )
  const input = p.getByLabel('筛选组件')
  await input.fill('日期选择框')
  assert.equal(await entries.count(), 1)
  await input.clear()
  const card = p.locator('#doc-controlled')
  const field = card.locator('input')
  await field.fill('2026-12-20')
  assert.equal(await p.locator('.catalog .chips').count(), 0)
  await p.getByLabel('套用外观').click()
  await p.getByRole('option', { name: 'Fluent' }).click()
  await p.locator('.demo [data-pd-component=DatePicker][data-shadow=soft]').first().waitFor()
  await card.locator('[data-pd-component=DatePicker][data-shadow=soft]').first().waitFor()
  assert.equal(await field.inputValue(), '2026-12-20')
  await card.getByRole('button', { name: '重置示例' }).click()
  assert.equal(await field.inputValue(), '2026-12-18')
  await card.getByText('查看代码').click()
  const code = await card.locator('pre').innerText()
  const raw = readFileSync('apps/docs/src/examples/DatePicker/02-controlled.tsx', 'utf8')
  assert.equal(code.trim(), raw.split('\n').slice(2).join('\n').trim())
  await card.getByRole('button', { name: '复制代码' }).click()
  await card.getByText('已复制').waitFor()
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), code.trim())
  await p.getByText('展开全部代码').click()
  assert.equal(await p.locator('.sample pre:visible').count(), 8)
  await p.getByText('收起全部代码').click()
  await p.locator('.onPage').getByText('限定可选范围').click()
  await p.waitForURL(base + 'DatePicker/limits')
  await p.reload()
  await p.waitForFunction(() => {
    const el = document.querySelector('#doc-limits')
    return el && el.getBoundingClientRect().top < 130 && el.getBoundingClientRect().top > 70
  })
  assert.equal(await p.locator('#doc-limits input').getAttribute('min'), '2026-12-10')
  await p.goto(base + 'Checkbox/all')
  const all = p.locator('#doc-all input').first()
  assert.ok(await all.evaluate((el) => el.indeterminate))
  await all.check()
  assert.equal(await p.locator('#doc-all input:checked').count(), 4)
  await p.setViewportSize({ width: 360, height: 810 })
  await p.locator('.browse').click()
  await input.fill('间距')
  await entries.first().click()
  await p.locator('#doc-gap').getByText('24 px').click()
  assert.ok(await p.locator('#doc-gap [style*="24px"]').count())
  const totals = {
    DatePicker: 8,
    ColorPicker: 5,
    Button: 10,
    Select: 5,
    Input: 8,
    Splitter: 2,
    VirtualList: 4,
    InfiniteScroll: 3,
    Empty: 4,
    Menu: 2,
    Dialog: 5,
    Container: 2,
    List: 1,
    Grid: 1,
    Tag: 1,
    Segmented: 1,
    CodeBlock: 2,
    Skeleton: 2,
    CommandPalette: 2,
    ScrollArea: 1,
    TimePicker: 1,
    Typography: 1,
    Form: 3,
    Table: 2,
    Tree: 2,
    Dropdown: 1,
    Upload: 1,
    Card: 3,
    Checkbox: 5,
    Flex: 5,
    SpeedDial: 2,
  }
  for (const name of Object.values(JSON.parse(readFileSync('packages/react/registry.json'))).flat()) {
    const n = totals[name] ?? 1
    await p.goto(base + name)
    await p.getByRole('heading', { name, exact: true, level: 1 }).waitFor()
    assert.equal(await p.locator('.sample').count(), n)
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('.samplePreview')].every(
            (el) => el.scrollWidth <= el.clientWidth + 1,
          ),
      ),
      name,
    )
  }
  assert.deepEqual(errors, [])
})
