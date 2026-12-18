import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { preview } from 'vite'
import { firefox, webkit } from 'playwright'
import { launchBrowser } from '../tests/browser.mjs'
const inventory = JSON.parse(readFileSync('packages/react/registry.json'))
const items = Object.values(inventory).flat()
assert.ok(items.length)
assert.equal(new Set(items).size, items.length)
const engines = process.argv.slice(2)
const server = await preview({ root: 'apps/docs', preview: { host: '127.0.0.1', port: 0 } })
const base = server.resolvedUrls.local[0]
const out = '.artifacts/component-review'
mkdirSync(out, { recursive: true })
const failures = []
const selected = [
  'Splitter',
  'VirtualList',
  'InfiniteScroll',
  'Empty',
  'Skeleton',
  'CommandPalette',
  'Input',
  'Tag',
  'TimePicker',
  'ColorPicker',
  'Calendar',
  'Select',
  'Slider',
  'Upload',
  'Tabs',
  'Form',
  'Checkbox',
  'Radio',
  'Transfer',
  'TreeSelect',
  'DatePicker',
]
try {
  for (const engine of engines.length ? engines : ['chromium']) {
    const b =
      engine === 'chromium'
        ? await launchBrowser()
        : await { firefox, webkit }[engine].launch(
            engine === 'firefox'
              ? { firefoxUserPrefs: { 'network.proxy.type': 0 } }
              : { executablePath: process.env.WEBKIT_PATH },
          )
    try {
      for (const width of [360, 1280]) {
        const page = await b.newPage({
          viewport: { width, height: 860 },
          colorScheme: width === 360 ? 'dark' : 'light',
          hasTouch: width === 360,
        })
        page.setDefaultTimeout(4500)
        const report = {}
        let current
        page.on('pageerror', (e) => failures.push([engine, width, current, e.message]))
        page.on('response', (r) => {
          if (r.status() >= 400) failures.push([engine, width, current, r.status(), r.url()])
        })
        await page.goto(base + '#studio')
        await page.locator('.chips').first().waitFor()
        await page
          .locator('.chips button')
          .filter({ hasText: width === 360 ? 'Material' : 'Fluent' })
          .click()
        for (const name of items) {
          current = name
          await page.evaluate((name) => (location.hash = 'components/' + name), name)
          await page.getByRole('heading', { name, exact: true, level: 1 }).waitFor()
          const demo = page.locator('.demo').first()
          const info = await demo.evaluate((el) => {
            const controls = [
              ...el.querySelectorAll('button,input,select,textarea,summary,a[href]'),
            ].filter((c) => c.getClientRects().length)
            return {
              width: el.clientWidth,
              overflow: el.scrollWidth - el.clientWidth,
              bodyOverflow: document.documentElement.scrollWidth - innerWidth,
              controls: controls.length,
              unstyled: controls
                .filter((c) => c.tagName === 'BUTTON' && getComputedStyle(c).appearance === 'auto')
                .map((c) => c.textContent),
              nativePanels: el.querySelectorAll(
                'select,datalist,input:is([type=time],[type=datetime-local],[type=date],[type=color])',
              ).length,
              empty: !el.firstElementChild?.childElementCount && !el.textContent.trim(),
              clipped: controls
                .filter((c) => c.tagName === 'BUTTON' && c.scrollWidth > c.clientWidth + 3)
                .map((c) => c.textContent),
              unnamed: controls
                .filter(
                  (c) =>
                    !c.labels?.length &&
                    !c.getAttribute('aria-label') &&
                    !c.textContent.trim() &&
                    !c.placeholder &&
                    !c.getAttribute('aria-labelledby'),
                )
                .map((c) => c.type),
            }
          })
          report[name] = info
          if (
            info.overflow > 2 ||
            info.bodyOverflow > 2 ||
            info.empty ||
            info.unstyled.length ||
            info.nativePanels ||
            info.clipped.length ||
            info.unnamed.length
          )
            failures.push([engine, width, name, info])
          if (engine === 'chromium' && process.env.CAPTURE === '1' && selected.includes(name))
            await demo.screenshot({ path: out + '/' + name + '-' + width + '.png' })
        }
        writeFileSync(out + '/' + engine + '-' + width + '.json', JSON.stringify(report, null, 2))
        console.log(
          engine,
          b.version(),
          width,
          Object.keys(report).length,
          'checked',
          failures.length,
          'findings',
        )
        await page.close()
      }
    } finally {
      await b.close()
    }
  }
} finally {
  await server.close()
}
if (failures.length) {
  console.log(JSON.stringify(failures))
  process.exitCode = 1
}
