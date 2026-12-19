// Run via consumer.mjs after installing the locally packed packages.
import { chromium, firefox, webkit } from 'playwright'
import { preview } from 'vite'
import { copyFileSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
const options = { host: '127.0.0.1', port: 0 }
const names = ['Core', 'Glass', 'Material', 'Fluent', 'Paper', 'Mono', '混合风格']
const output = resolve('.artifacts/appearance')
const inventory = Object.values(JSON.parse(readFileSync('packages/react/registry.json'))).flat()
const sample = '[data-specimen]'
async function select(p, name) {
  await p.getByRole('button', { name, exact: true }).click()
  return decodeURIComponent(
    (await p.locator('a[download="prism.json"]').getAttribute('href')).split(',')[1],
  )
}
async function prepare(dir, cli, url) {
  const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: dir, stdio: 'inherit' })
  const put = (path, text) => writeFileSync(join(dir, path), text)
  const b = await chromium.launch()
  const generated = 'src/prism/config.generated.ts'
  const read = () => readFileSync(join(dir, generated), 'utf8')
  try {
    const p = await b.newPage()
    p.setDefaultTimeout(5000)
    await p.goto(url + '#studio')
    for (const [i, name] of names.entries()) {
      const json = await select(p, name)
      put('prism.json', json)
      run(cli, 'sync')
      put('src/style' + i + '.ts', read())
    }
    await p.getByLabel('预设名').fill('download')
    await p.getByRole('button', { name: '另存当前外观' }).click()
    const href = await p.locator('[download="prism.json"]').getAttribute('href')
    put('prism.json', decodeURIComponent(href.split(',')[1]))
    run(cli, 'add', 'button')
    const before = read()
    run(cli, 'sync')
    assert.equal(read(), before)
  } finally {
    await b.close()
  }
  for (const file of ['specimen', 'atlas'])
    copyFileSync('apps/docs/src/' + file + '.tsx', join(dir, 'src/' + file + '.tsx'))
  mkdirSync(join(dir, 'public'), { recursive: true })
  copyFileSync('apps/docs/public/prism.svg', join(dir, 'public/prism.svg'))
  const version = JSON.parse(readFileSync('packages/react/package.json')).version
  put(
    'src/demo.tsx',
    readFileSync('apps/docs/src/demo.tsx', 'utf8')
      .replace(/^import .*package.json'.*/m, 'const version=' + JSON.stringify(version))
      .replaceAll('import.meta.env.BASE_URL', "'/'"),
  )

  put(
    'src/main.tsx',
    `import {createRoot} from 'react-dom/client'
 import * as P from '@crackrammer/prism-design-react'
 import '@crackrammer/prism-design-react/styles.css'
 import {Button as Copy} from './prism/button'
 import {config} from './prism/config.generated'
 import {Atlas} from './atlas'
 import {Specimen} from './specimen'
 ${names.map((_, i) => 'import {config as c' + i + "} from './style" + i + "'").join('\n')}
 const presets=[${names.map((_, i) => 'c' + i)}]
 const index=Number(location.search.slice(1))
 const atlas=new URLSearchParams(location.search).get('atlas')
 createRoot(document.getElementById('root')!).render(atlas!==null?<Atlas config={presets[Number(atlas)]}/>:<>
 <P.PrismProvider config={presets[index]}><Specimen/></P.PrismProvider>
 <P.PrismProvider config={config}><section id="mixed">
 <P.Button preset="download">Local</P.Button><Copy preset="download">Copy</Copy>
 </section></P.PrismProvider></>)`,
  )
  const tsc = join(dir, '../node_modules/.bin/tsc')
  const bad = () => {
    const result = spawnSync(tsc, ['--noEmit'], { cwd: dir, encoding: 'utf8' })
    assert.notEqual(result.status, 0)
    assert.match(result.stdout, /not assignable/)
    return result.stdout
  }
  put(
    'src/check.tsx',
    `import {Button} from '@crackrammer/prism-design-react'
 import {Button as Copy} from './prism/button'
 export const typos=[<Button preset="downlaod"/>,<Copy preset="downlaod"/>,<Button color="brnad"/>,<Copy color="brnad"/>]`,
  )
  assert.equal(bad().split('error TS').length, 5)
  put('src/check.tsx', '')
  const good = readFileSync(join(dir, 'prism.json'), 'utf8')
  put('prism.json', '{"version":1}')
  run(cli, 'sync')
  assert.equal(bad().split('error TS').length, 3)
  put('prism.json', good)
  run(cli, 'sync')
  put(
    'src/check.tsx',
    `import {Button} from '@crackrammer/prism-design-react'
 import {Button as Copy} from './prism/button'
 export const valid=[<Button color="brand"/>,<Copy color="brand"/>]`,
  )
  run('npm', 'run', 'build')
}
async function capture(page, url, key, host) {
  await page.goto(url)
  await page.waitForFunction(
    (expected) => document.querySelectorAll('[data-case]').length === expected,
    inventory.length - 5,
  )
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      Array.from(document.images, (i) => {
        i.loading = 'eager'
        return i.decode()
      }),
    )
  })
  await page
    .waitForFunction(
      () =>
        Array.from(document.querySelectorAll('[data-case]')).every((el) => {
          const doc = el.querySelector('iframe')?.contentDocument ?? el
          const part = doc.querySelector('[data-pd-component="' + el.dataset.case + '"]')
          return (
            part?.getClientRects().length &&
            (part.tagName !== 'CANVAS' || part.getContext('2d').getImageData(0, 0, 1, 1).data[3])
          )
        }),
      undefined,
      { timeout: 5000 },
    )
    .catch(async (error) => {
      const missing = await page.evaluate(() =>
        Array.from(document.querySelectorAll('[data-case]'))
          .filter(
            (el) =>
              !(el.querySelector('iframe')?.contentDocument ?? el)
                .querySelector('[data-pd-component="' + el.dataset.case + '"]')
                ?.getClientRects().length,
          )
          .map((e) => e.dataset.case),
      )
      throw Error(key + ' missing ' + missing.join(', '), { cause: error })
    })
  const metrics = await page.evaluate(async () => {
    await Promise.all(
      Array.from(document.querySelectorAll('iframe'), async (f) => {
        await f.contentDocument.fonts.ready
        await Promise.all(
          Array.from(f.contentDocument.images, (i) => {
            i.loading = 'eager'
            return i.decode()
          }),
        )
      }),
    )
    // Native dialogs move focus into their frame. Reset the top document
    // scroll and focus before measuring regardless of frame load order.
    document.body.tabIndex = -1
    document.body.focus({ preventScroll: true })
    window.scrollTo(0, 0)
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    return Object.fromEntries(
      Array.from(document.querySelectorAll('[data-case]'), (el) => {
        const doc = el.querySelector('iframe')?.contentDocument ?? el
        return [
          el.dataset.case,
          Array.from(doc.querySelectorAll('[data-pd-component="' + el.dataset.case + '"]'), (node) => {
            const s = node.ownerDocument.defaultView.getComputedStyle(node)
            return [
              node.tagName,
              node.getBoundingClientRect().toJSON(),
              s.font,
              s.color,
              s.backgroundColor,
              s.border,
              s.borderRadius,
              s.padding,
              s.gap,
              s.boxShadow,
              s.backdropFilter,
            ]
          }),
        ]
      }),
    )
  })
  // Record unmodified geometry above. Snap only the test grid origins to
  // physical pixels for capture, so fractional tracks don't resample painted
  // edges, gradients or modal frames. The components keep their original size.
  await page.evaluate(() => {
    const snap = (v) => Math.round(v * devicePixelRatio) / devicePixelRatio - v + 'px'
    for (const cell of document.querySelectorAll('[data-case]')) {
      const { x, y } = cell.getBoundingClientRect()
      Object.assign(cell.style, { position: 'relative', left: snap(x), top: snap(y) })
    }
  })
  // Full-page capture paints offscreen tiles and nested modal frames. Wait
  // for each host to produce two identical frames independently. Never use
  // the other host as a retry target or relax the byte-for-byte comparison.
  const options = { fullPage: true, caret: 'hide' }
  let previous = await page.screenshot(options)
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => done())))
    const shot = await page.screenshot(options)
    if (previous.equals(shot)) {
      writeFileSync(join(output, key + '-' + host + '.png'), shot)
      return { metrics, shot }
    }
    previous = shot
  }
  throw Error(key + ' unstable on ' + host)
}
async function compare(engine, studio, app, report) {
  const browser = await engine.launch({
    // Use one CPU raster path for off-screen dialog tiles in Chromium.
    // GPU compositing can round identical antialiased corner pixels differently.
    args: engine === chromium ? ['--disable-gpu-rasterization', '--disable-gpu-compositing'] : undefined,
    firefoxUserPrefs: engine === firefox ? { 'network.proxy.type': 0 } : undefined,
    executablePath: engine === webkit ? process.env.WEBKIT_PATH : undefined,
  })
  try {
    for (const width of [1280, 390]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        hasTouch: width < 600,
      })
      const [a, b, atlas] = await Promise.all(Array.from({ length: 3 }, () => context.newPage()))
      const errors = []
      for (const p of [a, b, atlas]) {
        p.setDefaultTimeout(7000)
        p.on('pageerror', (e) => errors.push(e.message))
      }
      await a.goto(studio + '#studio')
      for (const colorScheme of ['light', 'dark']) {
        for (const p of [a, b, atlas]) await p.emulateMedia({ colorScheme })
        for (const [i, name] of names.entries()) {
          const key = [engine.name(), width, colorScheme, i].join('-')
          await select(a, name)
          await b.goto(app + '?' + i)
          const shots = await Promise.all(
            [a, b].map(async (p, j) => {
              const el = p.locator(sample)
              await el.waitFor()
              // Match the specimen origin and backdrop across the two hosts, including fractional layout.
              await p.mouse.move(width - 1, 890)
              const stage = await p.addStyleTag({
                content: `
  body {margin:0;overflow:hidden}
  body *:has([data-specimen]) {display:contents !important}
  body *:not(:has([data-specimen])):not([data-specimen],[data-specimen] *){display:none!important}
  [data-specimen]{width:min(540px,100vw)!important;border-radius:0!important}
 `,
              })
              await el.evaluate((e) => {
                e.style.height = Math.ceil(e.getBoundingClientRect().height) + 'px'
              })
              await p.evaluate(() => document.fonts.ready)
              await el.evaluate(async (e) => {
                await Promise.all(
                  e.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {})),
                )
              })
              const metrics = await el.evaluate((node) =>
                Array.from(node.querySelectorAll('*'), (e) => {
                  const s = getComputedStyle(e)
                  return [
                    e.tagName,
                    e.getBoundingClientRect().toJSON(),
                    s.font,
                    s.color,
                    s.backgroundColor,
                    s.border,
                    s.borderRadius,
                    s.padding,
                    s.boxShadow,
                    s.backdropFilter,
                    s.opacity,
                    s.transform,
                  ]
                }),
              )
              writeFileSync(join(output, key + '-' + j + '.json'), JSON.stringify(metrics))
              const shot = await el.screenshot({ animations: 'disabled', caret: 'hide' })
              await el.evaluate((e) => {
                e.style.height = ''
              })
              await stage.evaluate((e) => e.remove())
              writeFileSync(join(output, key + (j ? '-consumer' : '-studio') + '.png'), shot)
              return shot
            }),
          )
          const samples = await a
            .locator('[data-sample]')
            .evaluateAll((nodes) => nodes.map((n) => n.dataset.sample))
          assert.deepEqual(samples.sort(), ['Button', 'Card', 'Checkbox', 'Input', 'Select'])
          assert.deepEqual(
            JSON.parse(readFileSync(join(output, key + '-0.json'))),
            JSON.parse(readFileSync(join(output, key + '-1.json'))),
            key,
          )
          if (!shots[0].equals(shots[1])) console.log('different:', key)
          const styles = await b.locator('#mixed button').evaluateAll((nodes) =>
            nodes.map((n) => {
              const s = getComputedStyle(n)
              return [
                n.dataset.preset,
                n.dataset.color,
                n.dataset.variant,
                n.dataset.shape,
                s.color,
                s.backgroundColor,
                s.minHeight,
                s.borderRadius,
                s.boxShadow,
              ]
            }),
          )
          assert.equal(styles[0][0], 'download')
          assert.deepEqual(styles[0], styles[1])
          report.push({ key, name, samples, equal: shots[0].equals(shots[1]) })
          const sheet = key + '-atlas'
          // Keep the same rendering surface for both full-page captures.
          // Navigation replaces the document and the two origins stay isolated.
          const first = await capture(atlas, studio + 'atlas.html?atlas=' + i, sheet, 'studio')
          const second = await capture(atlas, app + '?atlas=' + i, sheet, 'consumer')
          assert.deepEqual(first.metrics, second.metrics, sheet)
          assert.deepEqual([...samples, ...Object.keys(first.metrics)].sort(), [...inventory].sort())
          const equal = first.shot.equals(second.shot)
          if (!equal) console.log('different:', sheet)
          report.push({
            key: sheet,
            name: name + ' · 扩展组件',
            samples: Object.keys(first.metrics),
            equal,
          })
        }
      }
      const submit = b.locator('button[type=submit]')
      await submit.focus()
      assert.equal(await submit.evaluate((e) => e === document.activeElement), true)
      if (width > 600) {
        await submit.hover()
        assert.equal(await submit.evaluate((e) => e.matches(':hover')), true)
      }
      assert.equal(await a.locator('[aria-busy=true]').first().isDisabled(), true)

      await submit.press('Enter')
      await b.getByText('已保存', { exact: true }).waitFor()
      assert.ok(await b.getByText('禁用', { exact: true }).isDisabled())
      if (width < 600) await b.locator(sample).getByText('重置', { exact: true }).tap()
      else await b.locator(sample).getByText('重置', { exact: true }).click()
      await b.getByText('保存', { exact: true }).waitFor()
      for (const p of [a, b]) {
        const field = p.getByLabel('项目名称', { exact: true })
        await field.fill('Edit')
        const check = p.getByRole('checkbox', { name: '接收更新通知' })
        await check.uncheck()
        assert.equal(await check.isChecked(), false)
        const native = p.getByLabel('原生选择器', { exact: true })
        await native.selectOption('me')
        assert.equal(await native.inputValue(), 'me')
        const trigger = p.getByRole('button', { name: '可见范围' })
        await trigger.press('ArrowDown')
        const popup = p.locator('[data-slot=floating-panel]')
        await popup.waitFor()
        if (width < 600) await p.locator('[data-placement=sheet]').waitFor()
        const search = popup.getByRole('combobox')
        await search.fill('公开')
        await search.press('ArrowDown')
        await search.press('Enter')
        await popup.waitFor({ state: 'hidden' })
        assert.match(await trigger.innerText(), /公开/)
        assert.equal(await field.inputValue(), 'Edit')
      }
      assert.deepEqual(errors, [])
      await context.close()
    }
  } finally {
    await browser.close()
  }
}
export async function visual(root, cli) {
  mkdirSync(output, { recursive: true })
  const dir = join(root, 'verification')
  execFileSync(cli, ['create', 'verification'], { cwd: root })
  const docs = await preview({ root: 'apps/docs', preview: options })
  let app
  try {
    const url = docs.resolvedUrls.local[0]
    await prepare(dir, cli, url)
    app = await preview({ root: dir, configFile: false, preview: options })
    const report = []
    await Promise.all(
      [chromium, firefox, webkit].map(async (engine) => {
        await compare(engine, url, app.resolvedUrls.local[0], report)
        console.log(engine.name(), report.length, 'paired screenshots so far')
      }),
    )
    report.sort((a, b) => a.key.localeCompare(b.key))
    const count = report.reduce((n, row) => n + row.samples.length, 0)
    writeFileSync(join(output, 'report.json'), JSON.stringify({ count, report }, null, 2))
    writeFileSync(join(output, 'index.html'), gallery(report))
    assert.equal(count, inventory.length * names.length * 3 * 2 * 2)
    assert.ok(report.every((row) => row.equal))
    console.log(count, 'component comparisons passed')
  } finally {
    await app?.close()
    await docs.close()
  }
}

function gallery(report) {
  const rows = report
    .map(({ key, name, equal }) => {
      const [engine, width, mode] = key.split('-')
      return `<article data-engine="${engine}" data-width="${width}" data-mode="${mode}">
 <h2>${name} <small>${engine} · ${width}px · ${mode === 'light' ? '浅色' : '深色'} · ${equal ? '截图一致' : '存在差异'}</small></h2>
 <div>${['studio', 'consumer'].map((host, i) => `<figure><figcaption>${i ? '独立项目' : '主题工坊'}</figcaption><img src="${key}-${host}.png" alt="${name} ${host}" loading="lazy"></figure>`).join('')}</div>
 </article>`
    })
    .join('')
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>Prism Design · 外观验收</title><style>
 body{max-width:1120px;margin:auto;padding:3vw;color:#181b38;font:15px/1.6 system-ui,sans-serif}
 nav{position:sticky;top:0;display:flex;gap:12px;padding:16px 0;background:white;flex-wrap:wrap}
 select{font:inherit;padding:5px 13px;border-radius:8px;border:1px solid #cacde2;color:inherit;background:white}
 article{padding:16px 0 28px;border-top:1px solid #dde0f0}h2{margin:0 0 10px}
 small{color:#616a88;font-size:14px;font-weight:400;margin-left:12px}
 div{display:grid;grid-template-columns:1fr 1fr;gap:20px}figure{margin:0;min-width:0}
 figcaption{color:#5a5f80;margin-bottom:8px}img{max-width:100%;border-radius:8px}
 @media(max-width:700px){div{grid-template-columns:1fr}}</style>
 <h1>Prism Design · 外观验收</h1>
 <p>每组包括首批 5 个组件和其余 ${inventory.length - 5} 个组件。弹层在独立视口中展开。原生 Select 只比对收起外观。移动端使用浏览器模拟视口。</p>
 <nav><select aria-label="引擎" id="engine"><option>chromium</option><option>firefox</option><option>webkit</option></select>
 <select aria-label="宽度" id="width"><option value="1280">桌面 1280</option><option value="390">移动 390</option></select>
 <select aria-label="模式" id="mode"><option value="light">浅色</option><option value="dark">深色</option></select></nav>
 ${rows}<script>function update(){for(const row of document.querySelectorAll('article'))row.hidden=[...document.querySelectorAll('select')].some(s=>row.dataset[s.id]!==s.value)}document.addEventListener('change',update);update()</script></html>`
}
