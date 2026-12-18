import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { launchBrowser } from './browser.mjs'
import { preview } from 'vite'
test('production docs • all examples, 6 presets, keyboard, mobile and 5 templates', async (t) => {
  const server = await preview({ root: 'apps/docs', preview: { port: 0, host: '127.0.0.1' } })
  t.after(() => server.httpServer.close())
  const browser = await launchBrowser()
  t.after(() => browser.close())
  const page = await browser.newPage()
  page.setDefaultTimeout(3500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const url = 'http://127.0.0.1:' + server.httpServer.address().port
  await page.goto(url)
  const input = page.getByPlaceholder('name@example.com')
  await input.fill('draft@prism.local')
  await page.locator('[role=radio]').first().focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('[role=radio]').nth(1).getAttribute('aria-checked'), 'true')
  for (const d of ['Glass', 'Material', 'Mono', 'Paper', 'Fluent', 'Core']) {
    await page.getByRole('button', { name: d, exact: true }).click()
    await page.locator('.chips [aria-pressed=true]').filter({ hasText: d }).waitFor()
    assert.equal(await input.inputValue(), 'draft@prism.local')
  }
  await page.getByRole('button', { name: '搜索组件' }).click()
  await page.getByRole('dialog').waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await page.setViewportSize({ width: 375, height: 800 })
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
  await page.setViewportSize({ width: 1150, height: 840 })
  const ids = Object.values(JSON.parse(readFileSync('packages/react/registry.json'))).flat()
  for (const mode of ['light', 'dark']) {
    if (mode === 'dark') await page.getByRole('button', { name: '切换明暗' }).click()
    await page
      .locator('[data-pd-mode="' + (mode === 'dark' ? 'dark' : 'system') + '"]')
      .first()
      .waitFor()
    for (const design of ['Core', 'Glass', 'Material', 'Fluent', 'Paper', 'Mono']) {
      await page.goto(url + '/#studio')
      await page.locator('.chips button').filter({ hasText: design }).click()
      await page.locator('.chips [aria-pressed=true]').filter({ hasText: design }).first().waitFor()
      for (const name of ids) {
        await page.evaluate((name) => (location.hash = 'components/' + name), name)
        await page.getByRole('heading', { name, exact: true, level: 1 }).waitFor()
        assert.ok(await page.locator('.demo').count(), name)
      }
    }
  }
  await page.evaluate(() => (location.hash = 'components/Button'))
  await page.locator('.propsPanel').getByLabel('loading').check()
  assert.ok(await page.locator('.demo [aria-busy=true]').isDisabled())
  for (const name of ['Minimal', 'Dashboard', 'Desktop', 'Workbench', 'Mobile']) {
    await page.evaluate((name) => (location.hash = 'templates/' + name), name)
    await page.locator('.chips a.active').filter({ hasText: name }).waitFor()
  }
  await page.setViewportSize({ width: 800, height: 710 })
  await page.goto(url + '/integration.html?case=ray')
  await page.getByRole('button', { name: 'Nodes' }).click()
  const bounds = await page
    .locator('[data-slot=floating-panel]')
    .evaluate((el) => [el.scrollHeight, el.clientHeight])
  assert.ok(bounds[0] <= bounds[1] + 1, 'only the list should scroll, not the whole popup')
  await page.getByRole('listbox').getByRole('option').first().click()
  await page.locator('output').filter({ hasText: 'outside' }).waitFor()
  assert.deepEqual(errors, [])
})
