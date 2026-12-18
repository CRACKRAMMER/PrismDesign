import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { firefox, webkit } from 'playwright'
import { preview } from 'vite'
import { launchBrowser } from './browser.mjs'
const live = process.env.PD_LIVE_WEBSITE === '1'
let server, browser
before(async () => {
  if (!live) server = await preview({ root: 'apps/docs', preview: { host: '127.0.0.1', port: 0 } })
  const engine = process.env.PD_TEST_ENGINE
  browser =
    engine === 'firefox'
      ? await firefox.launch({ firefoxUserPrefs: { 'network.proxy.type': 0 } })
      : engine === 'webkit'
        ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
        : await launchBrowser()
})
after(async () => {
  await browser?.close()
  await server?.close()
})
async function fixture(t, width = 375) {
  const p = await browser.newPage({ viewport: { width, height: 820 } })
  const errors = []
  t.after(async () => {
    await p.close()
    assert.deepEqual(errors, [])
  })
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(live ? 18000 : 3300)
  const demo = p.locator('.demo').first()
  const panel = p.locator('[data-slot=floating-panel]')
  const go = async (name) => {
    const base = live ? 'https://projects.crackrammer.com/prism-design/' : server.resolvedUrls.local[0]
    await p.goto(base + '#components/' + name)
    await p.getByRole('heading', { name, exact: true, level: 1 }).waitFor()
  }
  return { p, demo, panel, go }
}
test('tag actually unmounts, undo restores it, and notification uses the same inline action', async (t) => {
  const { go, demo } = await fixture(t)
  for (const name of ['Tag', 'Card']) {
    await go(name)
    const button = demo.locator('[data-slot=inline-action]')
    assert.equal(await button.evaluate((el) => getComputedStyle(el).appearance), 'none')
    await button.press('Enter')
    await demo.getByText('撤销移除').waitFor()
    assert.equal(await button.count(), 0)
    assert.doesNotMatch(await demo.innerText(), /已移除|Prism Design|消息中心/)
    await demo.getByText('撤销移除').click()
    await button.waitFor()
  }
})
test('password reveal is a single icon inside the field, keyboard operable and disabled with the field', async (t) => {
  const { p, go } = await fixture(t, 320)
  await go('Input')
  const demo = p.locator('#doc-password .samplePreview')
  const input = demo.getByLabel('密码', { exact: true }),
    action = demo.getByRole('button')
  await input.fill('test')
  await action.click()
  assert.equal(await input.getAttribute('type'), 'text')
  assert.equal(await action.getAttribute('aria-label'), '隐藏')
  assert.equal(await action.textContent(), '')
  const a = await action.boundingBox(),
    b = await input.boundingBox()
  assert.ok(a.x + a.width <= b.x + b.width + 1 && a.height <= b.height)
  await action.press('Space')
  assert.equal(await input.getAttribute('type'), 'password')
  assert.equal(await input.inputValue(), 'test')
  await demo.getByLabel('禁用密码框').check()
  assert.ok(await action.isDisabled())
})
test('time range uses themed 24-hour columns with draft, constraints, Escape, refocus and clear', async (t) => {
  const { p, go, panel } = await fixture(t, 360)
  await go('TimePicker')
  const demo = p.locator('#doc-range .samplePreview')
  const start = demo.locator('input').first(),
    end = demo.locator('input').last()
  await start.click()
  const hour = panel.getByRole('group', { name: '小时' }),
    minute = panel.getByRole('group', { name: '分钟' })
  await hour.getByText('19', { exact: true }).click()
  await minute.getByText('45', { exact: true }).click()
  if (process.env.CAPTURE) await panel.screenshot({ path: '.artifacts/component-review/time-open.png' })
  await panel.getByText('确认').click()
  assert.equal(await start.inputValue(), '19:45')
  assert.ok(await start.evaluate((el) => document.activeElement === el))
  await end.press('ArrowDown')
  await hour.getByText('18', { exact: true }).click()
  assert.ok(await panel.getByText('确认').isDisabled())
  await p.keyboard.press('Escape')
  await panel.waitFor({ state: 'detached' })
  assert.equal(await end.inputValue(), '')
  await start.press('ArrowDown')
  await panel.getByText('清空').click()
  assert.equal(await start.inputValue(), '')
})
test('date, datetime and color share popup dismissal and commit by keyboard', async (t) => {
  const { p, demo, go, panel } = await fixture(t, 1200)
  for (const name of ['DatePicker', 'time', 'range', 'ColorPicker']) {
    await go(['time', 'range'].includes(name) ? 'DatePicker' : name)
    const field = ['time', 'range'].includes(name)
      ? p.locator('#doc-' + name + ' .samplePreview input').first()
      : demo.locator('input').first()
    if (name === 'time') await field.fill('')
    await field.press('ArrowDown')
    await panel.waitFor()
    await p.keyboard.press('Escape')
    await panel.waitFor({ state: 'detached' })
    assert.equal(await field.inputValue(), '')
    await field.press('ArrowDown')
    if (name === 'ColorPicker') await panel.getByRole('button', { name: '#1474df' }).press('Enter')
    else await panel.locator('button[aria-label$="-15"]').press('Enter')
    if (['ColorPicker', 'time'].includes(name)) await panel.getByText('确认').click()
    await panel.waitFor({ state: 'detached' })
    assert.match(await field.inputValue(), name === 'ColorPicker' ? /^#1474df$/ : /-15(T00:00)?$/)
  }
})
test('search suggestions, single selects, theme selection, tree and cascading panels are keyboard accessible', async (t) => {
  const { go, demo, panel } = await fixture(t)
  for (const [name, term, result] of [
    ['Combobox', 'gl', 'Glass'],
    ['Combobox', 'pa', 'Paper'],
  ]) {
    await go(name)
    await demo.locator('input').fill(term)
    await panel.waitFor()
    await demo.locator('input').press('Enter')
    await panel.waitFor({ state: 'detached' })
    assert.equal(await demo.locator('input').inputValue(), result)
  }
  for (const name of ['Select', 'TreeSelect', 'Cascader']) {
    await go(name)
    const trigger = demo.locator('[data-selection-trigger]').first()
    await trigger.press('ArrowDown')
    const list = panel.getByRole('listbox')
    await list.press('End')
    const expected = await list.getByRole('option').last().innerText()
    await list.press('Enter')
    await panel.waitFor({ state: 'detached' })
    assert.equal((await trigger.innerText()).trim(), expected.trim())
    if (name === 'Cascader') assert.equal(await demo.locator('[data-selection-trigger]').count(), 2)
  }
})
test('tags, form, tabs, checkbox, file upload, table and slider update the displayed state', async (t) => {
  const { go, demo, p } = await fixture(t)
  await go('Input')
  const tags = p.locator('#doc-tags .samplePreview')
  await tags.locator('input').fill('extra')
  await tags.locator('input').press('Enter')
  await tags.getByRole('button', { name: '移除 extra' }).click()
  assert.equal(await tags.locator('[data-slot=tag]').count(), 1)
  const field = demo.locator('input')
  await go('Form')
  await field.fill('test')
  await demo.getByText('保存').click()
  await demo.getByText('已保存').waitFor()
  await go('Tabs')
  await demo.getByRole('tab').first().press('ArrowRight')
  await demo.getByText('工作区设置').waitFor()
  await go('Checkbox')
  await demo.getByText('接收邮件').click()
  assert.ok(await field.isChecked())
  await go('Upload')
  await field.setInputFiles({ name: 'prism.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') })
  await demo.getByText('prism.txt').waitFor()
  await go('Table')
  await demo.locator('th button').click()
  assert.equal(await demo.locator('[aria-sort]').getAttribute('aria-sort'), 'ascending')
  await demo.getByRole('checkbox').first().check()
  await go('Slider')
  await field.press('ArrowRight')
  assert.equal(await field.inputValue(), '51')
})

test('calendar navigation, context keyboard shortcut, speed dial and tour dismissal', async (t) => {
  const { p, demo, go, panel } = await fixture(t)
  await go('DatePicker')
  const field = demo.locator('input').first()
  await field.press('ArrowDown')
  const day = panel.locator('button[aria-label$="-08"]')
  await day.press('ArrowDown')
  await p.keyboard.press('Enter')
  assert.match(await field.inputValue(), /-15$/)
  await go('Dropdown')
  await p.locator('#doc-context .samplePreview').getByText('右键查看菜单').press('Shift+F10')
  await panel.waitFor()
  await p.keyboard.press('Escape')
  await panel.waitFor({ state: 'detached' })
  await go('SpeedDial')
  await demo.getByRole('button', { name: '操作' }).click()
  await demo.getByRole('button', { name: '关闭' }).click()
  await demo.getByRole('button', { name: '操作' }).waitFor()
  await go('Dialog')
  await p.getByRole('button', { name: '打开引导' }).click()
  await p.getByRole('dialog').waitFor()
  await p.keyboard.press('Escape')
  await p.getByRole('dialog').waitFor({ state: 'hidden' })
})
test('language fallback ignores inherited object properties', async () => {
  const { i18n } = await import('../packages/i18n/dist/index.js')
  const t = i18n({ zh: { save: '保存' }, en: { cancel: 'Cancel' } }, 'en')
  assert.equal(t('zh-CN', 'save'), '保存')
  assert.equal(t('zh-CN', 'cancel'), 'Cancel')
  assert.equal(t('zh-CN', 'constructor'), 'constructor')
})

test('invite permissions follow the trigger, cancel cleanly and never submit on selection', async (t) => {
  const { p, panel } = await fixture(t, 1280)
  await p.goto(live ? 'https://projects.crackrammer.com/prism-design/' : server.resolvedUrls.local[0])
  const trigger = p.getByRole('button', { name: '成员权限', exact: true })
  await p.getByPlaceholder('name@example.com').fill('test@prism.local')
  await trigger.click()
  const list = panel.getByRole('listbox')
  await list.waitFor()
  assert.equal(await panel.getByRole('button').count(), 0)
  for (const width of [1280, 360, 980]) {
    await p.setViewportSize({ width, height: 820 })
    await trigger.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await p.waitForFunction(() => {
      const a = document.querySelector('[data-selection-trigger]').getBoundingClientRect()
      const b = document.querySelector('[data-slot=floating-panel]').getBoundingClientRect()
      return (
        Math.abs(a.width - b.width) < 1 &&
        Math.abs(a.left - b.left) < 1 &&
        b.right <= innerWidth &&
        b.bottom <= innerHeight
      )
    })
  }
  await list.getByRole('option', { name: '仅查看' }).click()
  await panel.waitFor({ state: 'detached' })
  assert.equal((await trigger.innerText()).trim(), '仅查看')
  await trigger.press('ArrowDown')
  await list.press('Home')
  await p.keyboard.press('Escape')
  await panel.waitFor({ state: 'detached' })
  await trigger.press('ArrowDown')
  const current = list.getByRole('option', { selected: true })
  assert.equal(await current.innerText(), '仅查看')
  assert.equal(await current.getAttribute('data-active'), 'true')
  await list.press('Tab')
  await panel.waitFor({ state: 'detached' })
  const submit = p.getByRole('button', { name: '发送邀请' })
  assert.ok(await submit.isVisible())
  assert.ok(await submit.evaluate((e) => e === document.activeElement))
  await trigger.click()
  await list.waitFor()
  await p.getByPlaceholder('name@example.com').click()
  await panel.waitFor({ state: 'detached' })
  assert.ok(await submit.isVisible())
})

test('Splitter clamps drag, arrows and bounds on both axes', async (t) => {
  const { go, p } = await fixture(t, 1100)
  await go('Splitter')
  const handle = p.locator('#doc-horizontal [role=separator]')
  await handle.press('ArrowRight')
  assert.equal(await handle.getAttribute('aria-valuenow'), '38')
  await handle.press('Home')
  assert.equal(await handle.getAttribute('aria-valuenow'), '20')
  const { x, y, width } = await handle.boundingBox()
  await p.mouse.move(x + width / 2, y + 8)
  await p.mouse.down()
  await p.mouse.move(x + 400, y + 30, { steps: 5 })
  await p.mouse.up()
  assert.equal(await handle.getAttribute('aria-valuenow'), '70')
  const row = p.locator('#doc-vertical [role=separator]')
  await row.press('End')
  await row.press('ArrowUp')
  assert.equal(await row.getAttribute('aria-valuenow'), '73')
  assert.equal(await row.getAttribute('aria-orientation'), 'horizontal')
})
test('VirtualList bounds DOM, scrolls to the final item and preserves history anchor', async (t) => {
  const { go, p } = await fixture(t)
  await go('VirtualList')
  const list = p.getByRole('region', { name: '文档目录' })
  assert.ok(
    await list.evaluate((el) => {
      const parent = el.closest('[data-pd-component="VirtualList"]').getBoundingClientRect()
      const box = el.getBoundingClientRect()
      return (
        box.height === 200 &&
        parent.height >= box.height &&
        box.top >= parent.top - 1 &&
        box.bottom <= parent.bottom + 1 &&
        getComputedStyle(el).pointerEvents === 'auto'
      )
    }),
  )
  assert.ok((await list.getByRole('listitem').count()) < 15)
  await list.evaluate((el) => {
    el.scrollTop = el.scrollHeight
  })
  await list.locator('[aria-posinset="10000"]').waitFor()
  assert.ok((await list.getByRole('listitem').count()) < 15)
  const logs = p.getByRole('region', { name: '构建日志' })
  await logs.evaluate((el) => {
    el.scrollTop = 340
  })
  await logs.locator('[aria-posinset="16"]').waitFor()
  const anchor = () =>
    logs.evaluate((el) => {
      const top = el.getBoundingClientRect().top
      const row = [...el.querySelectorAll('[role=listitem]')].find(
        (r) => r.getBoundingClientRect().bottom > top,
      )
      return [row.textContent, Math.round(row.getBoundingClientRect().top - top)]
    })
  const initial = await anchor()
  await p.getByText('加载更早的记录', { exact: true }).click()
  await logs.locator('[aria-setsize="200"]').first().waitFor()
  assert.deepEqual(await anchor(), initial)
})
test('CommandPalette focuses search, filters, skips disabled actions, handles IME, restores focus', async (t) => {
  const { go, p } = await fixture(t)
  await go('CommandPalette')
  const trigger = p.getByRole('button', { name: '选择命令', exact: true })
  await trigger.focus()
  await trigger.press('Enter')
  const search = p.getByRole('dialog').getByRole('combobox')
  await search.waitFor()
  assert.ok(await search.evaluate((el) => el === document.activeElement))
  await search.fill('create')
  assert.equal(await p.getByRole('option').count(), 1)
  await search.fill('zzzz')
  await p.getByText('没有匹配的命令').waitFor()
  await search.fill('')
  await search.press('ArrowDown')
  await search.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  assert.equal(await p.getByRole('option', { selected: true }).innerText(), '打开最近文档')
  await search.press('Enter')
  await search.waitFor({ state: 'hidden' })
  assert.equal(await p.locator('#doc-search output').innerText(), '打开最近文档')
  assert.ok(await trigger.evaluate((el) => el === document.activeElement))
  await trigger.press('Enter')
  await search.fill('new')
  await search.press('Escape')
  await search.waitFor({ state: 'hidden' })
  await trigger.press('Enter')
  assert.equal(await search.inputValue(), '')
})
test('InfiniteScroll appends once per page and recovers failed loads on demand', async (t) => {
  const { go, p } = await fixture(t)
  await go('InfiniteScroll')
  const feed = p.locator('#doc-feed [data-slot=scroll-area]')
  await feed.scrollIntoViewIfNeeded()
  for (const count of [10, 15]) {
    await feed.evaluate((el) => {
      el.scrollTop = el.scrollHeight
    })
    await feed
      .locator('article')
      .nth(count - 1)
      .waitFor()
    assert.equal(await feed.locator('article').count(), count)
  }
  await feed.getByText('没有更多内容').waitFor()
  const retry = p.locator('#doc-retry')
  await retry.getByText('加载更多', { exact: true }).click()
  await retry.getByText('加载失败', { exact: true }).waitFor()
  await retry.getByText('重试', { exact: true }).click()
  await retry.getByText('变更记录', { exact: true }).waitFor()
  assert.equal(await retry.locator('[data-slot=sentinel] button').count(), 0)
})
test('Skeleton switches to content and Empty offers a recovery action', async (t) => {
  const { go, p } = await fixture(t)
  await go('Skeleton')
  assert.equal(await p.locator('#doc-content [data-slot=line]').count(), 3)
  await p.getByRole('button', { name: '显示内容' }).click()
  await p.getByText('设计周报', { exact: true }).waitFor()
  assert.equal(await p.locator('#doc-content [data-slot=line]').count(), 0)
  await go('Empty')
  await p.getByRole('button', { name: '清除筛选' }).click()
  await p.getByText('设计规范 · 入门指南', { exact: true }).waitFor()
})
test('search by use case opens the shared component', async (t) => {
  const { go, p } = await fixture(t, 1380)
  await go('Input')
  const filter = p.getByLabel('筛选组件')
  await filter.fill('明暗模式')
  await p.locator('#components-list a').filter({ hasText: 'Select' }).click()
  await p.locator('#doc-mode').waitFor()
  await filter.fill('文档流')
  assert.equal(await p.locator('.catalog aside a').filter({ hasText: 'InfiniteScroll' }).count(), 1)
  await p.goto(p.url().split('#')[0] + '#components/UnknownWidget')
  await p.getByText('找不到这个组件').waitFor()
  assert.equal(await p.locator('.demo').count(), 0)
})
test('a virtual footer requests the next page near the edge of its own scroll region', async (t) => {
  const { p, go } = await fixture(t)
  await go('InfiniteScroll')
  const archive = p.getByRole('region', { name: '归档记录' })
  await archive.scrollIntoViewIfNeeded()
  await archive.evaluate((el) => {
    el.scrollTop = el.scrollHeight - el.clientHeight - 65
  })
  await archive.locator('[aria-setsize="60"]').first().waitFor()
  assert.ok((await archive.getByRole('listitem').count()) < 16)
  assert.ok(await archive.evaluate((el) => el.scrollTop > 600))
})

test('combined scenarios support mode selection, menu keyboard controls and panel dismissal', async (t) => {
  const { p, go } = await fixture(t, 1280)
  await go('Select')
  const root = p.locator('#doc-mode')
  await root.locator('[data-selection-trigger]').click()
  await p.getByRole('option', { name: '深色', exact: true }).click()
  await root.locator('[data-pd-mode=dark]').waitFor()
  await go('Menu')
  const nav = p.locator('#doc-menu nav')
  await nav.getByText('首页').press('ArrowRight')
  assert.equal(await nav.locator(':focus').innerText(), '我的')
  await p.keyboard.press('Enter')
  assert.equal(await nav.locator('[aria-current=page]').innerText(), '我的')
  await go('Dialog')
  for (const name of ['drawer', 'bottom', 'image']) {
    const button = p.locator('#doc-' + name + ' .samplePreview button').first()
    await button.click()
    await p.getByRole('dialog').waitFor()
    await p.keyboard.press('Escape')
    await p.getByRole('dialog').waitFor({ state: 'hidden' })
  }
})
test('custom colors preview hex input and switch foreground with the project palette', async (t) => {
  const { p, go, demo } = await fixture(t)
  await go('Button')
  await p.locator('.propsPanel input[aria-label="自定义色值"]').fill('#123456')
  await demo.locator('[data-color="#123456"]').waitFor()
  await p.waitForFunction(
    () => getComputedStyle(document.querySelector('.demo button')).backgroundColor === 'rgb(18, 52, 86)',
  )
  const colors = await p
    .locator('#doc-brand [data-color=brand]')
    .evaluateAll((es) => es.map((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e).color]))
  assert.deepEqual(
    colors.map((c) => c[0]),
    ['rgb(99, 52, 196)', 'rgb(225, 201, 255)'],
  )
  assert.notEqual(colors[0][1], colors[1][1])
})

test('date and clock share popup geometry above and below without scrolling the document', async (t) => {
  const { p, go, panel } = await fixture(t, 1280)
  await go('DatePicker')
  const field = p.locator('#doc-time input')
  await field.fill('2026-12-18T21:55')
  const settle = () =>
    p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  await settle()
  for (const [pos, side] of [
    [145, 'bottom'],
    [670, 'top'],
  ]) {
    await field.evaluate((el, pos) => window.scrollBy(0, el.getBoundingClientRect().top - pos), pos)
    await settle()
    await field.press('ArrowDown')
    await panel.waitFor()
    await settle()
    const position = () =>
      panel.evaluate((el) => [
        window.scrollY,
        el.dataset.placement,
        ...['x', 'y', 'width', 'height'].map((k) => Math.round(el.getBoundingClientRect()[k])),
      ])
    const before = await position()
    assert.equal(before[1], side)
    await panel.getByRole('button', { name: '21:55', exact: true }).click()
    const minutes = panel.getByRole('group', { name: '分钟' })
    await minutes.waitFor()
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    assert.deepEqual(await position(), before)
    assert.ok(await minutes.evaluate((el) => el.scrollTop > 0))
    await panel.getByRole('button', { name: '2026-12-18', exact: true }).click()
    assert.deepEqual(await position(), before)
    await p.keyboard.press('Escape')
    await panel.waitFor({ state: 'hidden' })
  }
})
test('catalog keeps visible items in place and reveals clipped entries only as far as necessary', async (t) => {
  const { p, go } = await fixture(t, 1380)
  await go('Button')
  const aside = p.locator('#components-list')
  await aside.evaluate((el) => (el.scrollTop = 235))
  const y = await aside.evaluate((el) => el.scrollTop)
  const link = aside.locator('a').evaluateAll((links) =>
    links
      .find((a) => {
        const r = a.getBoundingClientRect()
        return r.top > 310 && r.bottom < 480
      })
      ?.getAttribute('href'),
  )
  await aside.locator('a[href="' + (await link) + '"]').click()
  await aside.locator('a.active').waitFor()
  await p.waitForFunction(() => document.querySelector('aside a.active')?.hash === location.hash)
  assert.equal(await aside.evaluate((el) => el.scrollTop), y)
  await go('Empty')
  assert.ok(
    await aside.evaluate(
      (el) =>
        el.querySelector('a.active').getBoundingClientRect().bottom <=
        el.getBoundingClientRect().bottom + 1,
    ),
  )
})

test('merged confirm, refresh, shortcut and upload examples preserve their interaction contracts', async (t) => {
  const { p, go } = await fixture(t, 1280)
  await go('Dialog')
  await p.locator('#doc-confirm .samplePreview button').click()
  const dialog = p.getByRole('dialog')
  await dialog.getByRole('button', { name: '归档', exact: true }).click()
  await p.keyboard.press('Escape')
  await dialog.getByRole('alert').waitFor()
  await dialog.getByRole('button', { name: '再次归档' }).click()
  await p.locator('#doc-confirm [role=status]').waitFor()
  await go('CommandPalette')
  const area = p.locator('#doc-shortcuts .samplePreview')
  await area.getByLabel('笔记').press('Alt+k')
  assert.equal(await p.getByRole('dialog').count(), 0)
  await area.locator('button').first().press('Alt+k')
  await p.getByRole('dialog').waitFor()
  await p.keyboard.press('Escape')
  await go('ScrollArea')
  const scroll = p.locator('#doc-refresh [data-refreshable]')
  const swipe = (x, y) =>
    scroll.evaluate(
      (el, [x, y]) => {
        const point = { identifier: 1, clientX: 0, clientY: 0 }
        for (const [event, touches, changedTouches] of [
          ['touchstart', [point], []],
          ['touchend', [], [{ ...point, clientX: x, clientY: y }]],
        ]) {
          const touch = new Event(event, { bubbles: true })
          Object.defineProperties(touch, {
            touches: { value: touches },
            changedTouches: { value: changedTouches },
          })
          el.dispatchEvent(touch)
        }
      },
      [x, y],
    )
  await swipe(120, 90)
  await scroll.evaluate((e) => (e.scrollTop = 60))
  await swipe(0, 100)
  assert.equal(await scroll.locator('button').isDisabled(), false)
  await scroll.evaluate((e) => (e.scrollTop = 0))
  await swipe(0, 100)
  await swipe(0, 100)
  await scroll.getByText('已刷新 1 次').waitFor()
  await go('Upload')
  const zone = p.locator('#doc-drop [data-slot=dropzone]')
  await zone.evaluate((el) => {
    const dataTransfer = new DataTransfer()
    dataTransfer.items.add(new File(['example'], 'example.txt'))
    el.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }))
  })
  await zone.getByText('example.txt').waitFor()
  assert.equal(await zone.locator('input').evaluate((el) => el.files[0].name), 'example.txt')
})
