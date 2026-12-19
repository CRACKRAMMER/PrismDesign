import assert from 'node:assert/strict'
import { test } from 'node:test'
import { preview } from 'vite'
import { launchBrowser } from './browser.mjs'

test('studio blocks invalid exports and applies scoped project settings', async (t) => {
  const server = await preview({ root: 'apps/docs', preview: { port: 0, host: '127.0.0.1' } })
  t.after(() => server.close())
  const browser = await launchBrowser()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 360, height: 820 } })
  page.setDefaultTimeout(4000)
  await page.goto(server.resolvedUrls.local[0] + '#studio')
  const download = page.locator('a[download="prism.json"]')
  const editor = page.getByLabel('项目配置', { exact: true })
  const apply = page.getByRole('button', { name: '应用配置' })
  const alert = page.getByRole('alert')
  await page.getByLabel('预设名').fill('primary')
  await page.getByRole('button', { name: '另存当前外观' }).click()
  assert.match(await alert.innerText(), /primary/)
  assert.equal(await download.count(), 0)
  await editor.fill('{"design":"glass"}')
  await apply.click()
  assert.match(await alert.innerText(), /version/)
  assert.equal(await download.count(), 0)
  const config = {
    version: 1,
    variables: { gap: 17, fontSize: 19 },
    components: { Button: { defaults: { size: 'large' }, presets: { download: { shape: 'round' } } } },
  }
  await editor.fill(JSON.stringify(config))
  await apply.click()
  assert.deepEqual(
    JSON.parse(decodeURIComponent((await download.getAttribute('href')).split(',')[1])),
    config,
  )
  const sample = page.locator('[data-specimen]')
  assert.deepEqual(
    await sample.evaluate((el) => [
      getComputedStyle(el).fontSize,
      getComputedStyle(el).getPropertyValue('--pd-gap').trim(),
    ]),
    ['19px', '17px'],
  )
  assert.equal(await sample.locator('button[type=submit]').getAttribute('data-size'), 'large')
  assert.ok(
    await sample
      .locator('select')
      .evaluate((el) => getComputedStyle(el).backgroundImage.includes('svg')),
  )
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const size = page.getByLabel('字号', { exact: true }).first()
  await size.fill('')
  await size.blur()
  assert.equal(await alert.count(), 0)
  assert.deepEqual(
    JSON.parse(decodeURIComponent((await download.getAttribute('href')).split(',')[1])).variables,
    { gap: 17 },
  )
  await page.locator('.projectColors summary').click()
  await page.getByLabel('颜色名称').fill('brand')
  await page.getByRole('button', { name: '添加颜色' }).click()
  await page.locator('.toneField [data-selection-trigger]').click()
  await page.getByRole('option', { name: 'brand', exact: true }).click()
  const exported = JSON.parse(decodeURIComponent((await download.getAttribute('href')).split(',')[1]))
  assert.equal(exported.components.Button.defaults.color, 'brand')
  assert.equal(exported.colors.brand.light, '#7c3aed')
  await page.getByLabel('移除颜色 brand').click()
  assert.match(await alert.innerText(), /Button.defaults.color/)
  assert.equal(await download.count(), 0)
})
