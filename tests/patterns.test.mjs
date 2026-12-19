import { test } from 'node:test'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { launchBrowser } from './browser.mjs'

async function fixture(t) {
  const server = await preview({ root: 'apps/docs', preview: { host: '127.0.0.1', port: 0 } })
  t.after(() => server.close())
  const browser = await launchBrowser()
  t.after(() => browser.close())
  const p = await browser.newPage({
    viewport: { width: 360, height: 800 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  t.after(() => assert.deepEqual(errors, []))
  p.setDefaultTimeout(4500)
  return { p, base: server.resolvedUrls.local[0] }
}

test('patterns resolve to unique examples and work on a phone-sized screen', async (t) => {
  const { p, base } = await fixture(t)
  await p.goto(base + '#components/Tree')
  await p.locator('.browse').click()
  await p.getByLabel('筛选组件').fill('FileManager')
  await p.locator('.patternLinks a').click()
  await p.waitForURL(base + '#components/Tree/manager')
  const files = p.locator('#doc-manager')
  await files.waitFor()
  await p.waitForFunction(() => {
    const top = document.getElementById('doc-manager')?.getBoundingClientRect().top
    return top >= 100 && top < 180
  })
  assert.equal(await files.locator('tbody td:nth-child(2)').isVisible(), false)
  assert.equal(await files.locator('tbody small').isVisible(), true)
  const upload = files.locator('input[type=file]')
  const file = { name: 'test.txt', mimeType: 'text/plain', buffer: Buffer.from('test') }
  await upload.setInputFiles(file)
  await files.getByText('已加入 1 个本地文件').waitFor()
  await files.locator('tbody tr').filter({ hasText: 'test.txt' }).getByRole('button').click()
  await p.getByText('移至图片', { exact: true }).click()
  await files.getByText('图片', { exact: true }).click()
  await files.locator('tbody tr').filter({ hasText: 'test.txt' }).waitFor()
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await p.setViewportSize({ width: 1440, height: 900 })
  await files.getByRole('button', { name: '大小', exact: true }).click()
  assert.match(await files.locator('tbody tr').first().innerText(), /test.txt/)
  await p.keyboard.press('Control+k')
  const search = p.getByRole('dialog').getByRole('combobox')
  await search.fill('LogViewer')
  await search.press('Enter')
  await p.waitForURL(base + '#components/VirtualList/logs')
  const log = p.locator('#doc-logs .samplePreview')
  await log.getByLabel('搜索日志').fill('#1000')
  await log.getByText('复制结果').click()
  await log.getByText('已复制 1 条记录').waitFor()
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), '#1000 已读取模块')
  await log.getByLabel('搜索日志').fill('#1003')
  await log.getByText('无匹配日志').waitFor()
  await log.getByText('追加 10 条').click()
  await log.getByText('#1003', { exact: true }).waitFor()
  await log.getByLabel('搜索日志').clear()
  const view = log.locator('[data-slot=viewport]')
  await view.evaluate((el) => (el.scrollTop = el.scrollHeight))
  await log.getByText('跟随末尾').click()
  await log.getByText('追加 10 条').click()
  await log.getByText('#1020', { exact: true }).waitFor()
  assert.ok(await view.evaluate((el) => Math.abs(el.scrollHeight - el.scrollTop - el.clientHeight) < 2))
})

test('grid lab bounds mounted rows and keeps edits across jumps and collapsed groups', async (t) => {
  const { p, base } = await fixture(t)
  await p.goto(base + 'integration.html?case=grid-lab')
  const first = p.locator('[data-row-id="1"] [data-col="0"]')
  await first.press('End')
  const selected = (id, col = 0) =>
    p.waitForFunction(
      ([id, col]) =>
        document.activeElement?.closest('[data-row-id]')?.dataset.rowId === String(id) &&
        document.activeElement?.dataset.col === String(col),
      [id, col],
    )
  await selected(10000)
  assert.ok((await p.locator('[data-row-id]').count()) < 40)
  await p.keyboard.press('ArrowRight')
  await selected(10000, 1)
  await p.keyboard.press('Enter')
  const field = p.getByLabel('编辑数量 10000')
  await field.fill('-1')
  await field.press('Enter')
  assert.equal(await field.getAttribute('aria-invalid'), 'true')
  await field.fill('42')
  await field.press('Enter')
  await selected(10000, 1)
  await p.keyboard.press('Home')
  await selected(1, 1)
  await p.getByText('树形分组', { exact: true }).click()
  await first.press('ArrowUp')
  await selected(-1)
  await p.keyboard.press('ArrowLeft')
  await p.keyboard.press('ArrowDown')
  await selected(-2)
  await p.keyboard.press('End')
  await selected(10000)
  const last = p.locator('[data-row-id="10000"] [data-col="1"]')
  assert.equal(await last.innerText(), '数量 42')
  await last.click()
  await field.fill('10')
  await field.press('Escape')
  assert.equal(await last.innerText(), '数量 42')
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
})

test('code preview virtualizes long files and retains independent drafts', async (t) => {
  const { p, base } = await fixture(t)
  await p.goto(base + '#components/CodeBlock/editor')
  const card = p.locator('#doc-editor .samplePreview')
  const click = (name) => card.getByRole('button', { name, exact: true }).click()
  await click('编辑')
  const editor = card.getByLabel('编辑 app.ts')
  await editor.fill('const edited = 1')
  await card.getByText('items.ts', { exact: true }).click()
  await card.locator('[data-slot=viewport]').waitFor()
  assert.ok(
    (await card
      .locator('[data-slot=viewport]')
      .getByText(/export const item/)
      .count()) < 50,
  )
  await card.getByText('app.ts *', { exact: true }).click()
  await click('编辑')
  assert.equal(await editor.inputValue(), 'const edited = 1')
  await editor.press('Control+s')
  await card.getByText('已保存到示例 · 1 行').waitFor()
  await click('编辑')
  await editor.fill('next edit')
  await click('还原当前文件')
  assert.equal(await editor.inputValue(), 'const edited = 1')
})
