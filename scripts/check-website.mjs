import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { launchBrowser } from '../tests/browser.mjs'
import { preview } from 'vite'
import { resolve } from 'node:path'
const live = process.argv.includes('--live')
const local = live
  ? null
  : await preview({
      root: resolve('.artifacts/websites'),
      appType: 'mpa',
      configFile: false,
      build: { outDir: 'prism-design' },
      preview: { host: '127.0.0.1', port: 0 },
    })
const base = live ? 'https://projects.crackrammer.com/' : local.resolvedUrls.local[0]
const browser = await launchBrowser()
try {
  const page = await browser.newPage()
  const errors = []
  const samples = new Set()
  page.on('request', (request) => {
    if (/\.(mp3|webm)$/.test(request.url())) samples.add(request.url())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()])
  })
  page.setDefaultTimeout(live ? 18000 : 4000)
  if (!live)
    await page.route(base, (route) =>
      route.fulfill({
        path: resolve('.artifacts/websites/projects/index.html'),
        contentType: 'text/html',
      }),
    )
  await page.goto(base)
  assert.doesNotMatch(
    await page.getByRole('link', { name: /Prism Design/ }).innerText(),
    /六套主题|六种设计语言/,
  )
  await page.getByRole('link', { name: /Prism Design/ }).click()
  await page.getByRole('heading', { name: 'Prism Design', exact: true }).waitFor()
  assert.equal(new URL(page.url()).pathname, '/prism-design/')
  const version = JSON.parse(readFileSync('packages/react/package.json', 'utf8')).version
  assert.ok((await page.locator('.hero .release').innerText()).includes(version))
  assert.match(await page.locator('.hero p').innerText(), /开源组件库/)
  const stale = /六种设计语言|六套设计主题/
  assert.doesNotMatch(
    (await page.title()) +
      ' ' +
      (await page.locator('meta[name=description]').getAttribute('content')) +
      ' ' +
      (await page.locator('body').innerText()),
    stale,
  )
  await page.goto(base + 'prism-design/#start')
  await page.getByRole('heading', { name: '快速开始', exact: true }).waitFor()
  const guide = await page.locator('article.reading').innerText()
  const installed = guide.match(/npm install --save-exact @crackrammer\/prism-design-react@(\S+)/)?.[1]
  assert.ok(installed && installed !== '0.0.0-stage')
  if (installed !== version) {
    assert.match(guide, /npm 尚未发布全部/)
    const release = 'https://github.com/CRACKRAMMER/PrismDesign/releases/tag/v' + version
    assert.equal(await page.locator('article.reading a').first().getAttribute('href'), release)
  }
  console.log('Docs', version, 'npm install', installed)
  await page.goto(base + 'prism-design/#components/Typography')
  await page.getByRole('heading', { level: 1, name: 'Typography', exact: true }).waitFor()
  assert.doesNotMatch(await page.locator('.demo').first().innerText(), stale)
  await page.goto(base + 'prism-design/#home')
  await page.locator('.hero').waitFor()
  await page.waitForFunction(() =>
    [...document.querySelectorAll('header img, .hero img')].every((i) => i.naturalWidth > 0),
  )
  await page.getByRole('button', { name: 'Paper', exact: true }).click()
  await page.locator('.chips [aria-pressed=true]').filter({ hasText: 'Paper' }).first().waitFor()
  for (const [hash, heading] of [
    ['components/Image', 'Image'],
    ...['Splitter', 'CommandPalette', 'VirtualList', 'Skeleton', 'Empty', 'InfiniteScroll'].map(
      (name) => ['components/' + name, name],
    ),
    ['studio', '主题工坊'],
    ['templates/Desktop', '应用模板'],
    ['components/Button', 'Button'],
  ]) {
    await page.goto(base + 'prism-design/#' + hash)
    if (hash === 'components/Button') await page.reload()
    await page.getByRole('heading', { name: heading, exact: true, level: 1 }).waitFor()
    if (hash.startsWith('components/')) {
      await page.getByRole('heading', { name: '代码演示', exact: true }).waitFor()
      await page.locator('.sampleActions').first().getByText('查看代码').click()
      assert.match(
        await page.locator('.sample pre:visible').first().innerText(),
        /@crackrammer\/prism-design-react/,
      )
    }
    if (hash === 'templates/Desktop')
      await page.locator('.chips a.active').filter({ hasText: 'Desktop' }).waitFor()
    if (hash === 'components/Image')
      await page.waitForFunction(() => document.querySelector('.demo img')?.naturalWidth > 0)
  }
  await page.setViewportSize({ width: 360, height: 820 })
  await page.goto(base + 'prism-design/#studio')
  const components = page.getByLabel('配置组件', { exact: true })
  await components.waitFor()
  assert.equal(
    await components.locator('option').count(),
    Object.values(JSON.parse(readFileSync('packages/react/registry.json'))).flat().length,
  )
  await components.selectOption('Table')
  await page
    .locator('.editor')
    .getByRole('combobox', { name: '外观', exact: true })
    .selectOption('striped')
  await page.locator('[data-preview=Table] [data-pd-component=Table][data-variant=striped]').waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await components.selectOption('DatePicker')
  await page.locator('[data-preview=DatePicker] input').click()
  await page.locator('[data-slot=floating-panel][data-pd-component=DatePicker]').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('[data-slot=floating-panel]').waitFor({ state: 'hidden' })
  if (!live) {
    assert.equal(samples.size, 0)
    await page.goto(base + 'prism-design/#extensions/media')
    for (const tag of ['audio', 'video']) {
      await page.waitForFunction((tag) => document.querySelector(tag)?.duration > 0, tag)
      const element = page.locator(tag)
      assert.ok(
        await element.evaluate((n) => n.paused && n.currentSrc.includes('/prism-design/assets/')),
      )
    }
    assert.equal(samples.size, 2)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.goto(base + 'prism-design/#extensions/pdf-viewer')
    await page.locator('.textLayer span').first().waitFor()
    assert.ok(
      page.workers().some((worker) => worker.url().includes('/prism-design/assets/pdf.worker.min-')),
    )
  }
  if (installed === version) {
    assert.doesNotMatch(guide, /暂时仅提供/)
    const ids = JSON.parse(readFileSync('release-groups.json', 'utf8')).extensions
    for (const id of ids) {
      await page.goto(base + 'prism-design/#extensions/' + id)
      const href = `https://www.npmjs.com/package/@crackrammer/prism-design-${id}/v/${version}`
      await page.locator(`.extensions section a[href="${href}"]`).waitFor()
    }
  }
  assert.deepEqual(errors, [])
  for (const path of [
    'prism-design/integration.html',
    'prism-design/atlas.html',
    'prism-design/missing.js',
    'no-such-project/',
  ]) {
    const response = await page.request.get(base + path)
    assert.equal(response.status(), 404, path)
  }
  if (live) {
    const redirect = await page.request.get(base + 'prism-design', { maxRedirects: 0 })
    assert.ok([301, 308].includes(redirect.status()))
    assert.equal(new URL(redirect.headers().location, base).href, base + 'prism-design/')
  }
  console.log(
    'Passed',
    base,
    'directory, homepage, images, Paper, component reload, all studio options, mobile Table & DatePicker, desktop template, missing routes',
  )
} finally {
  await browser.close()
  await local?.close()
}
