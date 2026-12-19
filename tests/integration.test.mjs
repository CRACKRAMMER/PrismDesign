import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { launchBrowser } from './browser.mjs'
import { firefox, webkit } from 'playwright'

const url = process.env.PRISM_FIXTURE_URL
let browser, bundle
before(async () => {
  const engine = process.env.PRISM_TEST_ENGINE ?? 'chromium'
  const launch = {
    chromium: launchBrowser,
    firefox: () => firefox.launch({ firefoxUserPrefs: { 'network.proxy.type': 0 } }),
    webkit: () => webkit.launch({ executablePath: process.env.WEBKIT_PATH }),
  }
  browser = await launch[engine]()
  if (url) {
    assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/\?integration$/)
    return
  }
  bundle = await build({
    logLevel: 'error',
    entryPoints: ['apps/docs/src/integration.tsx'],
    alias: {
      '@crackrammer/prism-design-react': resolve('packages/react/dist/index.js'),
      '@crackrammer/prism-design-react/styles.css': resolve('packages/react/dist/styles.css'),
    },
    jsx: 'automatic',
    bundle: true,
    write: false,
    outdir: 'out',
    define: { 'process.env.NODE_ENV': '"production"' },
  })
})
after(async () => browser?.close())
async function fixture(t, name, width = 390, clock = false) {
  const p = await browser.newPage({ viewport: { width, height: 800 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  t.after(async () => {
    await p.close()
    assert.deepEqual(errors, [])
  })
  p.setDefaultTimeout(2300)
  if (clock) {
    await p.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
    await p.clock.pauseAt(new Date('2026-01-01T00:00:01Z'))
  }
  if (url) {
    await p.goto(url)
    await p.waitForFunction(() => typeof window.show === 'function', undefined, { polling: 30 })
  } else {
    await p.setContent(
      '<!doctype html><style>' +
        bundle.outputFiles.find((f) => f.path.endsWith('.css')).text +
        '</style><main></main>',
    )
    await p.addScriptTag({ content: bundle.outputFiles.find((f) => f.path.endsWith('.js')).text })
  }
  await p.evaluate((n) => window.show(n), name)
  await p.locator('main [data-pd-root]').first().waitFor({ state: 'attached' })
  return p
}
const events = (p) => p.evaluate(() => window.events)
const button = (p, name) => p.getByRole('button', { name, exact: true })
const panel = (p) => p.locator('[data-slot=floating-panel]')
const escape = (p) => p.keyboard.press('Escape')
const back = (p) => p.evaluate(() => window.back())

test('OmniReader: modal list inherits local theme, allows selection and consumes one Escape or outside click', async (t) => {
  const p = await fixture(t, 'reader')
  await button(p, 'Edit').click()
  const trigger = button(p, 'Books')
  for (const width of [360, 1280]) {
    await p.setViewportSize({ width, height: 800 })
    await trigger.click()
    await p
      .getByRole('option')
      .nth(width === 360 ? 1 : 3)
      .click()
    await panel(p).waitFor({ state: 'detached' })
    assert.ok(await trigger.evaluate((el) => el === document.activeElement))
  }
  assert.deepEqual(await events(p), ['trigger', ['1'], ['3']])
  await trigger.click()
  await panel(p).waitFor()
  assert.deepEqual(
    await panel(p).evaluate((el) => [
      !!el.closest('dialog[open]'),
      getComputedStyle(el).getPropertyValue('--pd-accent'),
    ]),
    [true, '#118844'],
  )
  await button(p, 'Delete').click()
  await panel(p).waitFor({ state: 'detached' })
  assert.deepEqual(await events(p), ['trigger', ['1'], ['3']])
  await trigger.click()
  await panel(p).waitFor()
  await escape(p)
  await panel(p).waitFor({ state: 'detached' })
  assert.equal(await p.locator('dialog[open]').count(), 1)
  assert.equal(await p.getByLabel('Draft').inputValue(), 'Unchanged')
  await escape(p)
  await p.locator('dialog[open]').waitFor({ state: 'detached' })
  assert.deepEqual(await events(p), ['trigger', ['1'], ['3'], 'escape'])
  assert.equal(await back(p), false)
})
for (const n of [5, 6])
  test('Reader sheet threshold at 639/640 with ' + n + ' items', async (t) => {
    const p = await fixture(t, n === 5 ? 'five' : 'six', 639)
    await button(p, 'Edit').click()
    await button(p, 'Books').click()
    await panel(p).waitFor()
    assert.equal((await panel(p).getAttribute('data-placement')) === 'sheet', n === 6)
    await p.setViewportSize({ width: 640, height: 800 })
    await p.locator('[data-slot=floating-panel]:not([data-placement=sheet])').waitFor()
  })
test('PrismRay: group filtering, locked values, mixed selection, panel state at 767/768 and IME', async (t) => {
  const p = await fixture(t, 'ray', 767)
  await button(p, 'Nodes').click()
  await panel(p).waitFor()
  assert.equal(await panel(p).getAttribute('data-placement'), 'sheet')
  const search = p.getByRole('combobox')
  await search.fill('Book 1')
  await p.setViewportSize({ width: 768, height: 800 })
  await p.locator('[data-slot=floating-panel]:not([data-placement=sheet])').waitFor()
  assert.equal(await search.inputValue(), 'Book 1')
  assert.ok(await search.evaluate((el) => el === document.activeElement))
  await search.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  assert.deepEqual(await events(p), [])
  await search.press('Enter')
  await search.fill('')
  const all = p.getByRole('checkbox')
  assert.ok(await all.evaluate((el) => el.indeterminate))
  await p.getByRole('option').nth(2).click({ force: true })
  await all.check()
  await all.uncheck()
  assert.deepEqual(await events(p), [
    ['6', '2', 'outside', '1'],
    ['6', '2', 'outside', '1', '0', '3', '4'],
    ['6', '2', 'outside'],
  ])
  // After clearing the batch the remaining enabled selection is 6. Wrap to 0 and skip disabled 2.
  await search.press('ArrowDown')
  await search.press('ArrowDown')
  await search.press('ArrowDown')
  await search.press('Enter')
  assert.deepEqual((await events(p)).at(-1), ['6', '2', 'outside', '3'])
})
test('PrismLink: dropdown flips above 42px clipped container, repositions and stays clickable', async (t) => {
  const p = await fixture(t, 'link', 940)
  await button(p, 'Profile').click()
  await panel(p).waitFor()
  assert.equal(await panel(p).getAttribute('data-placement'), 'top')
  await p.setViewportSize({ width: 400, height: 600 })
  await p.waitForFunction(
    () =>
      document.querySelector('[data-slot=floating-panel]').getBoundingClientRect().right <= innerWidth,
  )
  await button(p, 'Book 1').click()
  assert.deepEqual(await events(p), ['1'])
})
test('legacy menu cannot escape modal through body and may explicitly pass a click within it', async (t) => {
  const p = await fixture(t, 'legacy')
  await button(p, 'Legacy').click()
  await button(p, 'Old option').waitFor()
  assert.equal(await p.locator('dialog [data-slot=floating-panel]').count(), 1)
  await button(p, 'Apply').click()
  assert.deepEqual(await events(p), ['outside', 'apply'])
})
test('nested layers release scroll lock only on the final close', async (t) => {
  const p = await fixture(t, 'nested')
  await button(p, 'Child').click()
  await button(p, 'Popover').click()
  await button(p, 'Inside').waitFor()
  assert.ok(await back(p))
  await panel(p).waitFor({ state: 'detached' })
  assert.equal(await p.locator('dialog[open]').count(), 2)
  await escape(p)
  await p.getByRole('dialog', { name: 'Nested' }).waitFor({ state: 'hidden' })
  assert.equal(await p.evaluate(() => document.documentElement.style.overflow), 'hidden')
  assert.ok(await back(p))
  await p.locator('dialog[open]').waitFor({ state: 'detached' })
  assert.equal(await p.evaluate(() => document.documentElement.style.overflow), '')
})
test('back is consumed even if an async close guard rejects or is pending', async (t) => {
  const p = await fixture(t, 'guard')
  assert.ok(await back(p))
  assert.ok(await back(p))
  await escape(p)
  assert.deepEqual(await events(p), ['back'])
  await p.evaluate(() => window.answer(false))
  await escape(p)
  assert.deepEqual(await events(p), ['back', 'escape'])
  await p.evaluate(() => window.answer(true))
  await p.locator('dialog[open]').waitFor({ state: 'detached' })
  assert.equal(await back(p), false)
})
test('form: clear once, return focus, mixed checkbox, label once and local message overrides', async (t) => {
  const p = await fixture(t, 'form')
  await button(p, 'Clear').click()
  await button(p, 'Clear').click()
  assert.equal(await p.locator('input:focus').inputValue(), '')
  await p.getByText('Enable').click()
  assert.ok(await p.getByRole('checkbox').evaluate((el) => el.indeterminate))
  assert.equal(await p.locator('label label').count(), 0)
  assert.deepEqual(await events(p), ['', true])
  await button(p, 'Try again').waitFor()
  assert.doesNotMatch(await p.locator('main').innerHTML(), /[\u4e00-\u9fff]/)
})
test('confirm prevents repeat submission, blocks dismissal while busy and allows retry', async (t) => {
  const p = await fixture(t, 'confirm')
  const ok = button(p, 'Confirm')
  await ok.evaluate((el) => {
    el.click()
    el.click()
  })
  await p.locator('button[aria-busy=true]').waitFor()
  assert.ok(await back(p))
  assert.deepEqual(await events(p), ['submit'])
  await p.evaluate(() => window.answer(false))
  await p.getByRole('alert').waitFor()
  await ok.click()
  assert.deepEqual(await events(p), ['submit', 'submit'])
})
test('Rover drawer: scrollable content, safe top, ignored gesture zone, vertical pan and left swipe', async (t) => {
  const p = await fixture(t, 'rover')
  const dialog = p.getByRole('dialog')
  assert.equal(await dialog.evaluate((el) => getComputedStyle(el).paddingTop), '36px')
  assert.ok(
    await p.locator('[data-slot=dialog-body]').evaluate((el) => el.scrollHeight > el.clientHeight),
  )
  async function swipe(target, dx, dy) {
    await target.evaluate(
      (el, [dx, dy]) => {
        for (const type of ['touchstart', 'touchmove', 'touchend']) {
          const start = type === 'touchstart'
          // Desktop Firefox and WebKit do not expose constructible Touch objects.
          const init = {
            identifier: 1,
            target: el,
            clientX: 200 + (start ? 0 : dx),
            clientY: 200 + (start ? 0 : dy),
          }
          let event
          try {
            const point = new Touch(init)
            event = new TouchEvent(type, {
              bubbles: true,
              cancelable: true,
              touches: type === 'touchend' ? [] : [point],
              changedTouches: [point],
            })
          } catch (error) {
            if (!(error instanceof TypeError || error instanceof ReferenceError)) throw error
            event = new Event(type, { bubbles: true, cancelable: true })
            Object.defineProperties(event, {
              touches: { value: type === 'touchend' ? [] : [init] },
              changedTouches: { value: [init] },
            })
          }
          el.dispatchEvent(event)
        }
      },
      [dx, dy],
    )
  }
  await swipe(p.getByText('Terminal'), -120, 0)
  await swipe(p.getByText('Scroll'), -80, 180)
  assert.deepEqual(await events(p), [])
  await swipe(p.getByText('Scroll'), -120, 2)
  await dialog.waitFor({ state: 'hidden' })
  assert.deepEqual(await events(p), ['swipe'])
})
test('toast: overlapping hover, focus and detail pause use remaining time; sticky stays', async (t) => {
  const p = await fixture(t, 'toast', 600, true)
  const details = button(p, 'Details')
  await details.waitFor()
  await p.clock.runFor(400)
  await details.hover()
  await p.clock.runFor(2000)
  await details.focus()
  await p.mouse.move(1, 1)
  await p.clock.runFor(2000)
  await p.evaluate(() => window.pause(true))
  await details.blur()
  await p.clock.runFor(2000)
  assert.deepEqual(await events(p), [])
  await p.evaluate(() => window.pause(false))
  await p.clock.runFor(500)
  assert.deepEqual(await events(p), [])
  await p.clock.runFor(200)
  assert.deepEqual(await events(p), ['done'])
  await p.getByText('Sticky').waitFor()
})
test('initially open nested dialogs keep the inner native modal on top', async (t) => {
  const p = await fixture(t, 'initial')
  await button(p, 'Ready').click()
  await escape(p)
  await p.locator('dialog[open] dialog[open]').waitFor({ state: 'detached' })
  assert.equal(await p.locator('dialog[open]').count(), 1)
  assert.ok(await back(p))
  await p.locator('dialog[open]').waitFor({ state: 'detached' })
})
test('closing the parent from the application clears the open popup and its back handler', async (t) => {
  const p = await fixture(t, 'forced')
  await button(p, 'Choices').click()
  await panel(p).waitFor()
  await p.evaluate(() => window.answer(false))
  await panel(p).waitFor({ state: 'detached' })
  await p.locator('dialog[open]').waitFor({ state: 'detached' })
  assert.equal(await back(p), false)
  await p.evaluate(() => window.answer(true))
  await button(p, 'Choices').waitFor()
  assert.equal(await button(p, 'Choices').getAttribute('aria-expanded'), 'false')
})
test('keyboard-only list handles long labels, advances past disabled rows and scrolls', async (t) => {
  const p = await fixture(t, 'keys', 320)
  await button(p, 'Files').press('ArrowDown')
  const list = p.getByRole('listbox')
  await list.waitFor()
  assert.ok(await list.evaluate((el) => document.activeElement === el))
  await p.keyboard.press('End')
  await p.keyboard.press('Space')
  assert.deepEqual(await events(p), [['48']])
  await p.waitForFunction(() => document.querySelector('[role=listbox]')?.scrollTop > 0)
  assert.ok(await list.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  await escape(p)
  await panel(p).waitFor({ state: 'detached' })
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
})
test('a native app dialog above a registered layer keeps its own Escape and back handling', async (t) => {
  const p = await fixture(t, 'nested')
  await button(p, 'Child').waitFor()
  await p.evaluate(() => {
    const dialog = document.createElement('dialog')
    dialog.id = 'native-app-dialog'
    dialog.appendChild(document.createElement('button')).textContent = 'App action'
    document.body.append(dialog)
    dialog.showModal()
  })
  await button(p, 'App action').click()
  assert.equal(await back(p), false)
  await escape(p)
  await p.locator('#native-app-dialog').waitFor({ state: 'hidden' })
  await button(p, 'Child').waitFor()
  assert.ok(await back(p))
  await p.locator('dialog[open]').waitFor({ state: 'detached' })
})

test('native light dismiss cannot cancel a draft under a child panel', async (t) => {
  for (const name of ['native-host', 'registered-host']) {
    const p = await fixture(t, name, 720)
    const host = p.locator('dialog')
    await button(p, 'Open').click()
    await panel(p).waitFor()
    await p.mouse.click(8, 8)
    await panel(p).waitFor({ state: 'detached' })
    assert.equal(await host.isVisible(), true)
    assert.equal(await host.getAttribute('closedby'), 'any')
    assert.equal(await p.getByLabel('Draft').inputValue(), 'draft')
    assert.deepEqual(await events(p), [])
    await p.mouse.click(8, 8)
    await host.waitFor({ state: 'hidden' })
  }
})
test('native guard restores on interrupted gestures and respects host changes', async (t) => {
  const p = await fixture(t, 'registered-host', 720)
  for (const end of ['pointercancel', 'blur', 'pointerdown', 'changed', 'removed']) {
    await button(p, 'Open').click()
    await panel(p).waitFor()
    const host = p.locator('dialog')
    await host.dispatchEvent('pointerdown', { pointerId: 9, button: 0 })
    assert.equal(await host.getAttribute('closedby'), 'closerequest')
    const result = await host.evaluate(async (el, end) => {
      if (end === 'removed') el.remove()
      else if (end === 'blur') window.dispatchEvent(new Event('blur'))
      else {
        if (end === 'changed') el.setAttribute('closedby', 'none')
        window.dispatchEvent(new PointerEvent(end === 'changed' ? 'pointerup' : end, { pointerId: 9 }))
      }
      await Promise.resolve()
      const current = el.getAttribute('closedby')
      el.setAttribute('closedby', 'any')
      return current
    }, end)
    assert.equal(result, end === 'changed' ? 'none' : 'any')
  }
})
test('composition leaves Escape alone, editing consumes it before child and parent', async (t) => {
  const p = await fixture(t, 'registered-host', 720)
  await button(p, 'Open').click()
  const editor = p.getByLabel('Editor')
  await editor.dispatchEvent('keydown', { key: 'Escape', isComposing: true })
  await editor.dispatchEvent('keydown', { key: 'Escape', keyCode: 229 })
  assert.deepEqual(await events(p), [])
  await escape(p)
  assert.deepEqual(await events(p), ['edit'])
  assert.ok(await panel(p).isVisible())
  await escape(p)
  await panel(p).waitFor({ state: 'detached' })
  assert.ok(await p.locator('dialog').isVisible())
  await escape(p)
  await p.locator('dialog').waitFor({ state: 'hidden' })
  assert.deepEqual(await events(p), ['edit', 'escape'])
})
test('logical end alignment flips vertically and clamps at both viewport edges', async (t) => {
  for (const rtl of [true, false]) {
    const p = await fixture(t, rtl ? 'end-rtl' : 'end', 800)
    const a = button(p, 'Align')
    await a.click()
    const pop = panel(p)
    const rect = await a.boundingBox()
    const box = await pop.boundingBox()
    assert.equal(await pop.getAttribute('data-placement'), 'top')
    assert.ok(Math.abs(rtl ? rect.x - box.x : rect.x + rect.width - box.x - box.width) < 1)
    await a.evaluate((el, rtl) => (el.parentElement.style.left = rtl ? '720px' : '0px'), rtl)
    await p.setViewportSize({ width: 799, height: 800 })
    await p.waitForFunction((rtl) => {
      const r = document.querySelector('[data-slot=floating-panel]').getBoundingClientRect()
      return Math.abs(rtl ? innerWidth - r.right - 8 : r.left - 8) < 1
    }, rtl)
  }
})
test('password opt-out preserves ref, Tab, form and masking, native controls and hidden file events', async (t) => {
  const p = await fixture(t, 'native-inputs')
  const field = p.locator('input[name=secret]')
  assert.equal(await p.locator('[data-slot=password-input]').count(), 0)
  assert.equal(await field.getAttribute('autocomplete'), 'current-password')
  await field.fill('sample')
  await field.press('Tab')
  assert.equal(await p.evaluate(() => document.activeElement.textContent), 'Submit')
  await button(p, 'Submit').click()
  await p.evaluate(() => window.answer(true))
  await p.locator('[data-slot=password-input] button').click()
  assert.equal(await field.getAttribute('type'), 'text')
  for (const enable of [false, true]) {
    await p.evaluate((v) => window.answer(v), enable)
    await p.waitForFunction((v) => !!document.querySelector('[data-slot=password-input]') === v, enable)
    assert.equal(await field.inputValue(), 'sample')
    assert.equal(await field.getAttribute('type'), 'password')
  }
  await button(p, 'Submit').click()
  assert.equal(await p.locator('input:disabled').inputValue(), 'fixed')
  assert.equal(await p.locator('[data-native-appearance]').count(), 3)
  assert.ok(
    await p
      .locator('[data-native-appearance]')
      .evaluateAll((els) => els.every((el) => getComputedStyle(el).appearance !== 'none')),
  )
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'test.txt', mimeType: 'text/plain', buffer: Buffer.from('ok') })
  assert.deepEqual(await events(p), [[true, 'sample'], [true, 'sample'], 'test.txt'])
})
// Wait for the initially estimated 34px rows to be measured before taking
// the baseline. A 25px/45px pair differs from two estimates by exactly 2px.
async function measuredWindow(page) {
  await page.waitForFunction(() => {
    const rows = [...document.querySelectorAll('[data-slot=row]')].filter((el) =>
      el.querySelector('[data-line]'),
    )
    return (
      rows.length > 1 &&
      rows.every((el, i) => i === 0 || el.offsetTop === rows[i - 1].offsetTop + rows[i - 1].offsetHeight)
    )
  })
}
test('a pending first measurement cannot undo a scroll before the scroll event', async (t) => {
  const p = await fixture(t, 'fixed-history')
  await p.evaluate(() => {
    // Schedule a scroll between observer delivery and React's measurement commit.
    const NativeObserver = window.ResizeObserver
    let scrolled = false
    window.ResizeObserver = class extends NativeObserver {
      constructor(callback) {
        super((entries, observer) => {
          callback(entries, observer)
          if (!scrolled && entries.some((e) => e.target.matches('[data-slot=row]'))) {
            scrolled = true
            document.querySelector('[data-slot=viewport]').scrollTop = 2700
          }
        })
      }
    }
    window.show('history')
  })
  await p.locator('[data-line="180"]').waitFor({ state: 'attached' })
  await measuredWindow(p)
  assert.ok((await p.locator('[data-slot=viewport]').evaluate((el) => el.scrollTop)) > 2600)
})

test('measured virtual rows keep the same reading position after resize and prepend', async (t) => {
  const p = await fixture(t, 'history')
  const viewport = p.locator('[data-slot=viewport]')
  await viewport.evaluate((el) => (el.scrollTop = 2700))
  await p.waitForFunction(() => +document.querySelector('[data-line]').dataset.line > 140)
  await measuredWindow(p)
  const [id, y, initial] = await viewport.evaluate((el) => {
    const line = Array.from(el.querySelectorAll('[data-line]')).find(
      (node) => node.getBoundingClientRect().bottom > el.getBoundingClientRect().top,
    )
    return [+line.dataset.line, line.getBoundingClientRect().top, line.parentElement.offsetTop]
  })
  const row = p.locator('[data-line="' + id + '"]')
  await p.locator('[data-line="' + (id - 1) + '"]').evaluate((el) => (el.style.height = '110px'))
  await p.waitForFunction(
    ([id, y, initial]) =>
      document.querySelector('[data-line="' + id + '"]').parentElement.offsetTop > initial &&
      document.querySelector('[data-line="' + id + '"]').getBoundingClientRect().top === y,
    [id, y, initial],
  )
  await p.evaluate(() => window.answer(true))
  await p.waitForFunction(() => document.querySelector('[data-slot=viewport]').scrollTop > 5800)
  assert.equal((await row.boundingBox()).y, y)
  assert.ok((await p.locator('[data-line]').count()) < 20)
})

for (const mode of ['fixed-history', 'history']) {
  test(mode + ': prepending history keeps DOM identity, drafts and keyboard focus', async (t) => {
    const page = await fixture(t, mode)
    const view = page.locator('[data-slot=viewport]')
    await view.evaluate((el) => {
      el.scrollTop = 2700
    })
    await page.locator('[data-line="180"]').waitFor({ state: 'attached' })
    const line = page.locator('[data-line="180"] input')
    if (mode === 'history') await measuredWindow(page)
    await line.fill('unsaved')
    const node = await line.elementHandle()
    const previous = await page.locator('[data-line="178"]').elementHandle()
    const start = await line.boundingBox()
    await page.evaluate(() => window.answer(true))
    await page.waitForFunction(() => document.querySelector('[data-slot=viewport]').scrollTop > 5800)
    assert.equal(await node.evaluate((el) => el.isConnected && el === document.activeElement), true)
    assert.equal(await previous.evaluate((el) => el.isConnected), true)
    assert.equal(await line.inputValue(), 'unsaved')
    assert.equal((await line.boundingBox()).y, start.y)
    assert.ok((await page.locator('[data-line]').count()) < 20)
    await page.evaluate(() => window.answer(false))
    await page.waitForFunction(() => document.querySelector('[data-slot=viewport]').scrollTop < 3000)
    assert.equal(await node.evaluate((el) => el.isConnected && el === document.activeElement), true)
  })
}

test('custom float bounds keep a menu below at the threshold and flip only below it', async (t) => {
  const page = await fixture(t, 'bounds', 320)
  const menu = panel(page)
  await page.setViewportSize({ width: 320, height: 720 })
  await page.waitForFunction(
    () => document.querySelector('[data-slot=floating-panel]').offsetHeight === 266,
  )
  assert.deepEqual(await menu.boundingBox(), { x: 10, y: 444, width: 300, height: 266 })
  assert.equal(await menu.getAttribute('data-placement'), 'bottom')
  await page.setViewportSize({ width: 800, height: 684 })
  await page.waitForFunction(
    () => document.querySelector('[data-slot=floating-panel]').offsetHeight === 230,
  )
  assert.equal(await menu.getAttribute('data-placement'), 'bottom')
  assert.equal((await menu.boundingBox()).width, 352)
  await page.setViewportSize({ width: 800, height: 683 })
  await page.waitForFunction(
    () => document.querySelector('[data-slot=floating-panel]').dataset.placement === 'top',
  )
  assert.deepEqual(await menu.boundingBox(), { x: 10, y: 10, width: 352, height: 390 })
  await page.setViewportSize({ width: 800, height: 1000 })
  await page.waitForFunction(
    () => document.querySelector('[data-slot=floating-panel]').offsetHeight === 400,
  )
  assert.equal(await menu.getAttribute('data-placement'), 'bottom')
})

test('measured history keeps its anchor through reflow and recovers when the key is removed', async (t) => {
  const page = await fixture(t, 'history', 680)
  const view = page.locator('[data-slot=viewport]')
  await view.evaluate((el) => {
    el.scrollTop = 2700
  })
  const line = page.locator('[data-line="180"] input')
  await line.waitFor()
  await measuredWindow(page)
  await line.fill('draft')
  const node = await line.elementHandle()
  const top = (await line.boundingBox()).y
  const [above, initial] = await view.evaluate((el) => {
    const y = el.getBoundingClientRect().top
    const rows = Array.from(el.querySelectorAll('[data-line]'))
    const first = rows.findIndex((row) => row.getBoundingClientRect().bottom > y)
    return [rows[first - 1].dataset.line, el.scrollTop]
  })
  await page.addStyleTag({
    content: `[data-line="${above}"] { height: 180px !important } @media(max-width:480px) { [data-line="${above}"] { height: 320px !important } }`,
  })
  const movedBy = (distance) =>
    page.waitForFunction(
      (target) => document.querySelector('[data-slot=viewport]').scrollTop >= target,
      initial + distance,
    )
  await movedBy(120)
  await page.setViewportSize({ width: 440, height: 800 })
  await movedBy(240)
  assert.equal(await node.evaluate((el) => el === document.activeElement && el.value === 'draft'), true)
  assert.equal((await line.boundingBox()).y, top)
  await page.evaluate(() => window.answer(true))
  await page.waitForFunction(() => document.querySelector('[data-slot=viewport]').scrollTop > 5800)
  await view.evaluate((el) => {
    el.scrollTop = 0
  })
  await page.locator('[data-line="0"]').waitFor()
  await page.evaluate(() => window.answer(false))
  await page.locator('[data-line="100"]').waitFor()
  assert.equal(await view.evaluate((el) => el.scrollTop), 0)
  assert.ok((await page.locator('[data-line]').count()) < 20)
})

test('compound trigger keeps clear internal and restores focus to the primary button', async (t) => {
  const p = await fixture(t, 'compound')
  const primary = button(p, 'Filter')
  await primary.click()
  await button(p, 'Clear').click()
  await panel(p).waitFor()
  await escape(p)
  await p.waitForFunction(() => document.activeElement?.textContent === 'Filter')
  await primary.click()
  await button(p, 'Outside').click()
  await panel(p).waitFor({ state: 'hidden' })
  assert.deepEqual(await events(p), ['clear'])
})
for (const name of ['short-list', 'virtual-short'])
  test(
    name + ' keeps keyboard cursor visible after reflow without overriding manual scroll',
    async (t) => {
      const p = await fixture(t, name)
      await p.setViewportSize({ width: 639, height: 360 })
      const trigger = button(p, 'Status')
      await trigger.press('ArrowUp')
      const list = p.getByRole('listbox')
      await list.waitFor()
      await p.waitForFunction(() => document.activeElement?.getAttribute('role') === 'listbox')
      const check = async (placement, active) =>
        p.waitForFunction(
          ([placement, active]) => {
            const box = document.querySelector('[role=listbox]')
            const row = document.getElementById(box.getAttribute('aria-activedescendant'))
            if (
              !row ||
              row.textContent !== active ||
              box.closest('[data-placement]').dataset.placement !== placement
            )
              return false
            const b = box.getBoundingClientRect(),
              r = row.getBoundingClientRect()
            return r.top >= b.top - 1 && r.bottom <= b.bottom + 1
          },
          [placement, active],
        )
      await check('sheet', 'Item 2')
      const last = name === 'short-list' ? '5' : '999'
      await p.keyboard.press('End')
      await check('sheet', 'Item ' + last)
      await p.setViewportSize({ width: 640, height: 360 })
      await check('bottom', 'Item ' + last)
      assert.deepEqual(await events(p), [])
      await list.evaluate((box) => (box.scrollTop = 0))
      await p.waitForTimeout(90)
      await p.setViewportSize({ width: 639, height: 360 })
      await p.locator('[data-placement=sheet]').waitFor()
      await p.waitForTimeout(90)
      assert.equal(await list.evaluate((box) => box.scrollTop), 0)
      await p.keyboard.press('Home')
      await p.keyboard.press('End')
      await check('sheet', 'Item ' + last)
      await p.keyboard.press('Enter')
      assert.deepEqual(await events(p), [[last]])
    },
  )

test('a wrapped middle row stays visible on a short landscape viewport', async (t) => {
  const p = await fixture(t, 'eight-items')
  await p.setViewportSize({ width: 411, height: 360 })
  await button(p, 'Status').click()
  await p.locator('[data-placement=sheet]').waitFor()
  await p.getByRole('listbox').press('End')
  await p.keyboard.press('ArrowUp')
  await p.keyboard.press('ArrowUp')
  await p.setViewportSize({ width: 640, height: 360 })
  await p.waitForFunction(() => {
    const list = document.querySelector('[data-placement=bottom] [role=listbox]')
    if (!list) return false
    const row = document.getElementById(list.getAttribute('aria-activedescendant'))
    if (row?.textContent !== 'Item 5') return false
    const b = list.getBoundingClientRect(),
      r = row.getBoundingClientRect()
    return r.top >= b.top - 1 && r.bottom <= b.bottom + 1 && document.activeElement === list
  })
  await p.keyboard.press('Enter')
  assert.deepEqual(await events(p), [['5']])
})
