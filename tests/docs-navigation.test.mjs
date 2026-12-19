import { test } from 'node:test'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { launchBrowser } from './browser.mjs'

test('site navigation, search, system theme and small-screen shortcuts', async (t) => {
  const server = await preview({ root: 'apps/docs', preview: { host: '127.0.0.1', port: 0 } })
  t.after(() => server.close())
  const browser = await launchBrowser()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 820 }, colorScheme: 'light' })
  page.setDefaultTimeout(5000)
  const base = server.resolvedUrls.local[0]
  await page.goto(base)
  await page.locator('.hero').waitFor()
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.locator('#site[data-night=true]').waitFor()
  await page.emulateMedia({ colorScheme: 'light' })
  await page.locator('#site[data-night=false]').waitFor()
  await page.keyboard.press('Control+k')
  const search = page.getByRole('dialog').getByRole('combobox')
  await search.waitFor()
  assert.ok(await search.evaluate((el) => document.activeElement === el))
  await search.fill('不存在的组件')
  await page.getByRole('dialog').getByRole('status').waitFor()
  await search.fill('布局')
  await search.press('ArrowDown')
  await search.press('Enter')
  await page.waitForURL(base + '#components/Grid')
  await page.getByRole('button', { name: '搜索组件' }).click()
  await search.fill('文档流')
  await search.press('Enter')
  await page.waitForURL(base + '#components/InfiniteScroll')
  await page.locator('.docBar').getByText('API', { exact: true }).click()
  await page.waitForFunction(() => {
    const top = document.querySelector('#doc-api').getBoundingClientRect().top
    return top > 112 && top < 155
  })
  await page.locator('.browse').click()
  await page.getByLabel('筛选组件').fill('日期')
  await page.keyboard.press('Escape')
  await page.locator('#components-list').waitFor({ state: 'hidden' })
  await page.locator('.browse').click()
  await page.locator('#components-list a').filter({ hasText: 'DatePicker' }).first().click()
  await page.waitForURL(base + '#components/DatePicker')
  await page.waitForFunction(() => scrollY === 0)
  await page.getByRole('button', { name: '菜单', exact: true }).click()
  await page.locator('#primary-nav').getByText('主题工坊').click()
  await page.locator('.studioJump').getByText('预览').click()
  await page.waitForFunction(
    () =>
      document.activeElement.id === 'studio-preview' &&
      document.activeElement.getBoundingClientRect().top >= 112,
  )
  await page.locator('.studioJump').getByText('变量').click()
  await page.waitForFunction(() => document.activeElement.id === 'studio-vars')
  for (const [term, id] of [
    ['CodeEditor', 'code-editor'],
    ['TreeGrid', 'grid'],
    ['VideoPlayer', 'media'],
  ]) {
    await page.keyboard.press('Control+k')
    await search.fill(term)
    await search.press('Enter')
    await page.waitForURL(base + '#extensions/' + id)
    await page.locator('.extensions h1').filter({ hasText: term }).waitFor()
    await page.getByText('查看示例代码', { exact: true }).click()
    await page
      .locator('.extensions details pre code')
      .filter({ hasText: 'prism-design-' + id })
      .waitFor()
    await page.getByRole('button', { name: '复制示例链接' }).waitFor()
    await page.getByText('组件 API', { exact: true }).click()
    await page.locator('.extProps dt').first().waitFor()
    assert.equal(await page.locator('main').count(), 1)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await page.locator('[download="prism-chord.mp3"]').waitFor()
  await page.locator('[download="prism-wave.webm"]').waitFor()
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 790 })
    for (const route of ['home', 'start', 'components/Button', 'studio', 'templates']) {
      await page.goto(base + '#' + route)
      await page.locator('#site[data-page="' + route.split('/')[0] + '"] h1').waitFor()
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        route + ' ' + width,
      )
    }
  }
})
