import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { firefox, webkit } from 'playwright'
import { launchBrowser } from './browser.mjs'

let browser, script
before(async () => {
  browser = await {
    chromium: launchBrowser,
    firefox: () => firefox.launch({ firefoxUserPrefs: { 'network.proxy.type': 0 } }),
    webkit: () => webkit.launch({ executablePath: process.env.WEBKIT_PATH }),
  }[process.env.PRISM_TEST_ENGINE ?? 'chromium']()
  script = (
    await build({
      entryPoints: ['tests/fixtures/stable.jsx'],
      jsx: 'automatic',
      bundle: true,
      write: false,
      logLevel: 'error',
      define: { 'process.env.NODE_ENV': '"production"' },
    })
  ).outputFiles[0].text
})
after(() => browser?.close())
const settle = (p) =>
  p.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  )
const events = (p) => p.evaluate(() => window.log)
async function probe(t, name) {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  t.after(async () => {
    await p.close()
    assert.deepEqual(errors, [])
  })
  p.setDefaultTimeout(4000)
  await p.route('http://127.0.0.1:65500/**', (route) =>
    route.fulfill({ body: '<!doctype html><main></main>', contentType: 'text/html' }),
  )
  await p.goto('http://127.0.0.1:65500/')
  await p.addStyleTag({ content: readFileSync('packages/react/dist/styles.css', 'utf8') })
  await p.addScriptTag({ content: script })
  await p.evaluate((n) => {
    localStorage.setItem('first', JSON.stringify({ mode: 'dark' }))
    localStorage.setItem('second', JSON.stringify({ mode: 'light' }))
    window.show(n)
  }, name)
  await p.locator('main > [data-pd-root]').waitFor({ state: 'attached' })
  return p
}
test('native dialog forms and overrides respect pending and refused close guards', async (t) => {
  const p = await probe(t, 'native')
  await p.click('#submit')
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(() => window.back()), true)
  assert.deepEqual(await events(p), ['action'])
  await p.evaluate(() => window.answer(false))
  await p.locator('dialog[open]').waitFor()
  await p.click('#override')
  assert.deepEqual(await events(p), ['action', 'action'])
  await p.evaluate(() => window.answer(true))
  await p.locator('dialog').waitFor({ state: 'hidden' })
  assert.deepEqual(await events(p), ['action', 'action', false])
  assert.deepEqual(await p.evaluate(() => [document.documentElement.style.overflow, window.back()]), [
    '',
    false,
  ])
})
test('a late dialog can remount, then release the stack after native close()', async (t) => {
  const p = await probe(t, 'conditional')
  for (const mounted of [true, false, true]) {
    await p.evaluate((v) => window.mount(!v), mounted)
    await p.locator('dialog[open]').waitFor({ state: mounted ? 'visible' : 'detached' })
  }
  await p.evaluate(() => document.querySelector('dialog').close())
  await p.waitForFunction(() => !document.documentElement.style.overflow)
  assert.equal(await p.evaluate(() => window.back()), false)
})
test('Confirm ignores errors after closing and resets retries across sessions', async (t) => {
  const p = await probe(t, 'confirm')
  const submit = () => p.getByText('Save', { exact: true }).click()
  const reopen = async () => {
    await p.evaluate(() => window.setOpen(false))
    await p.locator('dialog').waitFor({ state: 'hidden' })
    await p.evaluate(() => window.setOpen(true))
    await p.locator('dialog').waitFor()
  }
  await submit()
  await p.evaluate(() => window.reject('failure'))
  await p.getByRole('alert').waitFor()
  await reopen()
  assert.equal(await p.getByRole('alert').count(), 0)
  await submit()
  await reopen()
  await p.evaluate(() => window.reject('old'))
  await settle(p)
  assert.deepEqual(await events(p), ['failed'])
  assert.equal(await p.getByRole('alert').count(), 0)
})
test('clear targets the main field even when the adornment is another input', async (t) => {
  const p = await probe(t, 'adornment')
  await p.locator('button').click()
  assert.equal(await p.inputValue('#prefix'), 'prefix')
  assert.equal(await p.inputValue('#primary'), '')
  assert.deepEqual(await events(p), [''])
  assert.equal(await p.evaluate(() => document.activeElement.id), 'primary')
})
for (const name of ['Checkbox', 'Radio', 'Switch'])
  test(name + ' ref and checked state follow wrapper changes', async (t) => {
    const p = await probe(t, name)
    await p.click('#check')
    for (let i = 0; i < 2; i++) {
      await p.click('#change')
      assert.ok(
        await p.evaluate(
          () =>
            window.field.current === document.querySelector('#check') && window.field.current.checked,
        ),
      )
    }
  })
test('Form preserves the submitter and accepts submissions without one', async (t) => {
  const p = await probe(t, 'submit')
  await p.click('#save')
  await p.locator('form').evaluate((f) => f.requestSubmit())
  assert.deepEqual(await events(p), [
    [
      ['title', 'draft'],
      ['intent', 'save'],
    ],
    [['title', 'draft']],
  ])
})
test('inline preference adapters settle and a key change loads the new store', async (t) => {
  const p = await probe(t, 'pref')
  await p.getByText('dark').waitFor()
  await p.click('#pref')
  await p.getByText('light').waitFor()
  await settle(p)
  assert.ok(await p.evaluate(() => window.renders < 10))
})
test('InfiniteScroll fills a short fixed viewport and stops when hasMore becomes false', async (t) => {
  const p = await probe(t, 'pages')
  await p.waitForFunction(() => document.querySelector('#rows')?.textContent === '4')
  await settle(p)
  assert.equal((await events(p)).length, 4)
})
test('InfiniteScroll does not spin when an auto load adds nothing', async (t) => {
  const p = await probe(t, 'stall')
  await p.waitForFunction(() => window.log.length > 0)
  await settle(p)
  await settle(p)
  assert.equal((await events(p)).length, 1)
})
test('router retains query and fragment on navigate, back and forward', async (t) => {
  const p = await probe(t, 'router')
  const path = '/books?tag=css#ch2'
  await p.evaluate((v) => window.route.navigate(v, window), path)
  assert.equal(await p.evaluate(() => window.route.route.read()), path)
  await p.evaluate(() => window.route.navigate('/other', window))
  await p.goBack()
  await p.waitForFunction(() => window.route.route.read() !== '/other')
  assert.equal(await p.evaluate(() => window.route.route.read()), path)
  await p.goForward()
  await p.waitForFunction(() => window.route.route.read() === '/other')
})

test('external token CSS preserves provider colors, font and density', async (t) => {
  const p = await probe(t, 'theme')
  for (const name of ['core', 'paper']) {
    await p.addStyleTag({ content: readFileSync('packages/theme-' + name + '/dist/tokens.css', 'utf8') })
    assert.deepEqual(
      await p.locator('button').evaluate((el) => {
        const s = getComputedStyle(el)
        const sample = document.createElement('div')
        el.append(sample)
        sample.style.height = 'var(--pd-h)'
        sample.style.width = 'var(--pd-gap)'
        return [
          s.getPropertyValue('--pd-accent').trim(),
          s.getPropertyValue('--pd-font-size').trim(),
          s.getPropertyValue('--pd-radius').trim(),
          sample.offsetHeight,
          sample.offsetWidth,
        ]
      }),
      ['#ff0000', '22px', '2px', 44, 16],
    )
  }
})
test('store changes discard stale failures, reset empty values and await writes', async (t) => {
  const p = await probe(t, 'stores')
  const wait = (value) =>
    p.waitForFunction((v) => document.querySelector('output').textContent === v, value)
  await wait('dark:')
  await p.evaluate(() => window.save())
  await p.waitForFunction(() => !!window.finish)
  await p.evaluate(() => window.store(1))
  await wait('light:')
  await p.evaluate(() => {
    window.finish()
    delete window.finish
  })
  await settle(p)
  await wait('light:')
  await p.evaluate(() => window.save())
  await p.waitForFunction(() => !!window.finish)
  assert.deepEqual(await events(p), ['wrote'])
  await p.evaluate(() => window.finish())
  await p.waitForFunction(() => window.log.length === 2)
  await p.evaluate(() => window.store(2))
  await wait('light:Error: broken')
  await p.evaluate(() => window.store(3))
  await wait('light:')
})
test('InfiniteScroll restarts after resetting a completed result set', async (t) => {
  const p = await probe(t, 'reset')
  await p.waitForFunction(() => window.log.length === 3)
  await p.evaluate(() => window.reset())
  await p.waitForFunction(() => window.log.length === 6)
  assert.deepEqual(await events(p), [0, 0, 0, 1, 1, 1])
})
test('imperative parent close cannot interrupt a nested async guard or fire false close events', async (t) => {
  const p = await probe(t, 'nested')
  await p.locator('dialog dialog[open]').waitFor()
  await p.evaluate(() => {
    const [outer, inner] = document.querySelectorAll('dialog')
    inner.close()
    new MutationObserver(() => window.log.push('toggled')).observe(inner, {
      attributes: true,
      attributeFilter: ['open'],
    })
    outer.close()
  })
  await settle(p)
  assert.deepEqual(await events(p), ['refused'])
  await p.evaluate(() => window.resolve(false))
  await p.click('dialog button')
  assert.equal(await p.locator('dialog[open]').count(), 2)
  assert.equal(await p.locator('dialog').first().getAttribute('aria-labelledby'), 'custom')
  await p.evaluate(() =>
    document.querySelector('dialog').dispatchEvent(new Event('cancel', { cancelable: true })),
  )
  assert.deepEqual(await events(p), ['refused', 'clicked', 'cancel'])
})
test('native cancel obeys the popup Escape veto', async (t) => {
  const p = await probe(t, 'cancel')
  await p.getByText('trigger').click()
  await p.locator('[data-slot=floating-panel]').waitFor()
  await p.evaluate(() =>
    document.querySelector('dialog').dispatchEvent(new Event('cancel', { cancelable: true })),
  )
  await settle(p)
  assert.deepEqual(await events(p), ['Escape'])
  assert.equal(await p.locator('[data-slot=floating-panel]').count(), 1)
})
test('custom viewport margins cap intrinsic list width', async (t) => {
  const p = await probe(t, 'bounds')
  await p.setViewportSize({ width: 320, height: 720 })
  await p.locator('button').click()
  const rect = await p.locator('[data-slot=floating-panel]').boundingBox()
  assert.ok(rect.x >= 40 && rect.x + rect.width <= 280)
})
test('closing a native grandparent dismisses a controlled panel', async (t) => {
  const p = await probe(t, 'ancestor')
  await p.evaluate(() => document.querySelectorAll('dialog').forEach((el) => el.showModal()))
  await p.locator('dialog button').click()
  await p.locator('[data-slot=floating-panel]').waitFor()
  await p.evaluate(() => document.querySelector('#parent').close())
  await p.waitForFunction(() => window.log.length === 2)
  assert.deepEqual(await events(p), [true, false])
})
test('dial outside pointer, mixed segmented siblings and tooltip tab order', async (t) => {
  const p = await probe(t, 'focus')
  await p.getByText('dial').click()
  await p.click('#other')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'other')
  await p.getByRole('radio').first().press('ArrowRight')
  assert.equal(await p.evaluate(() => document.activeElement.textContent), 'b')
  assert.equal(await p.getByText('hint').evaluate((el) => el.parentElement.tabIndex), -1)
})
test('drop filters extensions and MIME types before updating input.files', async (t) => {
  const p = await probe(t, 'upload')
  await p.locator('[data-slot=dropzone]').evaluate((el) => {
    const dt = new DataTransfer()
    for (const [name, type] of [
      ['a.txt', 'text/plain'],
      ['b.PNG', 'image/png'],
      ['c.jpg', 'image/jpeg'],
    ])
      dt.items.add(new File(['x'], name, { type }))
    el.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }))
  })
  assert.deepEqual(await events(p), [['b.PNG', 'c.jpg']])
})
test('dynamic fields reindex on removal and group errors focus an enabled input', async (t) => {
  const p = await probe(t, 'form')
  await p.getByText('send').click()
  await p.waitForFunction(() => document.activeElement.id === 'first')
  await p.check('#first')
  await p.getByText('add').click()
  await p.locator('input[type=radio] ~ div input').last().fill('second')
  await p.getByText('remove').first().click()
  await p.locator('output').getByText('second').waitFor()
  await p.getByText('send').click()
  await p.waitForFunction(() => window.log.length === 1)
  assert.deepEqual(await events(p), [
    [
      ['choice', 'first'],
      ['rows[0].title', 'second'],
    ],
  ])
})
test('checkbox group keeps disabled values during bulk updates', async (t) => {
  const p = await probe(t, 'group')
  const all = p.locator('input').first()
  assert.ok(await all.evaluate((el) => el.indeterminate))
  await all.click()
  await all.click()
  assert.deepEqual(await events(p), [['a', 'b', 'c'], ['a']])
})
test('tag tokenization, creation, sorting and maximum selection count', async (t) => {
  const p = await probe(t, 'tags')
  await p.locator('button').click()
  assert.equal(await p.getByRole('option').first().innerText(), 'c')
  const input = p.getByRole('combobox')
  await input.fill('alpha,beta,')
  await input.fill('gamma')
  await input.press('Enter')
  await input.fill('overflow,')
  assert.equal(await input.inputValue(), 'overflow,')
  assert.deepEqual(await events(p), [
    ['alpha', 'beta'],
    ['alpha', 'beta', 'gamma'],
  ])
})
test('virtual listbox reaches the last option with bounded DOM', async (t) => {
  const p = await probe(t, 'long')
  await p.locator('button').click()
  const box = p.getByRole('listbox')
  await box.evaluate((el) => (el.scrollTop = 20000))
  await settle(p)
  await p.setViewportSize({ width: 700, height: 800 })
  await settle(p)
  assert.equal(await box.evaluate((el) => el.scrollTop), 20000)
  await box.press('End')
  await p.getByText('Option 9999', { exact: true }).waitFor()
  assert.ok((await p.getByRole('option').count()) < 35)
  await box.press('Enter')
  assert.deepEqual(await events(p), [['9999']])
})
test('table sort follows the column key, filtering resets the page and detail rows expand', async (t) => {
  const p = await probe(t, 'table')
  const table = p.locator('#orders.grid')
  await table.getByText('ID', { exact: false }).first().click()
  await p.evaluate(() => window.toggle(true))
  await table.locator('[aria-sort=ascending]').getByText(/ID/).waitFor()
  await table.getByText('下一页').click()
  await table.locator('select').selectOption('b')
  assert.equal((await events(p)).at(-1).page, 1)
  await table.locator('[aria-expanded]').first().click()
  await table.getByText('row 1').waitFor()
  assert.equal(
    await table
      .locator('th')
      .last()
      .evaluate((el) => getComputedStyle(el).position),
    'sticky',
  )
})
test('month, year, ISO week, formatted date and bidirectional range constraints', async (t) => {
  const p = await probe(t, 'dates')
  const field = (i) => p.locator('[data-slot=picker] > input').nth(i)
  for (const [i, label, result] of [
    [0, '2025-09', '2025-09'],
    [1, '2025', '2025'],
    [2, '2024-12-31', '2025-W01'],
    [3, '2026-03-05', '05/03/2026'],
  ]) {
    await field(i).click()
    const panel = p.locator('[data-slot=floating-panel]')
    if (i === 3) assert.ok(await panel.locator('[aria-label="2026-03-02"]').isDisabled())
    await panel.locator('[aria-label="' + label + '"]').click()
    assert.equal(await field(i).inputValue(), result)
  }
  assert.equal(await field(5).getAttribute('max'), '2026-01-04')
  assert.equal(await field(6).getAttribute('min'), '2026-01-02')
  await field(4).click()
  await p.getByRole('group', { name: '秒', exact: true }).waitFor()
})
test('gradient picker preserves alpha, angle and custom presets', async (t) => {
  const p = await probe(t, 'color')
  await p.locator('input').first().click()
  await p.getByLabel('#123456').click()
  assert.equal(await p.locator('[data-slot=floating-panel] output:empty').count(), 0)
  await p.getByText('渐变').click()
  await p.getByLabel('A', { exact: true }).press('ArrowLeft')
  await p.getByText('确认').click()
  assert.equal(
    await p.locator('input').first().inputValue(),
    'linear-gradient(90deg, #123456fe, #ffffff)',
  )
})
test('chat follows append only at bottom and honors same-turn scroll plus prepend', async (t) => {
  const p = await probe(t, 'chat')
  const el = p.locator('[data-slot=viewport]')
  await p.waitForFunction(() => document.querySelector('[data-slot=viewport]').scrollTop === 7800)
  await p.evaluate(() => window.append())
  await p.waitForFunction(() => document.querySelector('[data-slot=viewport]').scrollTop === 7840)
  await el.evaluate((v) => {
    v.scrollTop = 1200
    window.prepend()
  })
  await p.locator('[data-id="130"]').waitFor()
  await p.evaluate(() => window.append())
  await settle(p)
  assert.equal(await el.evaluate((v) => v.scrollTop), 3200)
})

test('sticky action and data cells use real widths and preserve row colors in both directions', async (t) => {
  const p = await probe(t, 'fixed')
  for (const rtl of [false, true]) {
    await p.locator('#ledger').evaluate((el, rtl) => {
      el.dir = rtl ? 'rtl' : 'ltr'
      el.scrollLeft = rtl ? -220 : 220
      el.scrollTop = 55
    }, rtl)
    await settle(p)
    const result = await p.locator('#ledger').evaluate((el) => {
      const row = el.querySelector('thead tr')
      const headers = [...row.cells].map((x) => x.getBoundingClientRect())
      const colors = Array.from(el.querySelectorAll('tbody tr'))
        .slice(0, 3)
        .map((tr) => [
          getComputedStyle(tr).backgroundColor,
          getComputedStyle(tr.cells[2]).backgroundColor,
        ])
      return {
        colors,
        x: Math.abs(el.scrollLeft),
        edges: headers
          .slice(1, 4)
          .map((h, i) => (el.dir === 'rtl' ? headers[i].left - h.right : h.left - headers[i].right)),
      }
    })
    assert.ok(result.x > 200)
    assert.ok(
      result.edges.every((n) => Math.abs(n) < 1.1),
      JSON.stringify(result),
    )
    assert.ok(result.colors.every(([row, cell]) => row === cell))
    assert.equal(new Set(result.colors.map((c) => c[0])).size, 3)
  }
})
test('filter removal clears the query and third sort click restores row order', async (t) => {
  const p = await probe(t, 'table')
  await p.locator('select').selectOption('b')
  await p.evaluate(() => window.toggle('hide'))
  await p.locator('select').waitFor({ state: 'detached' })
  await p.evaluate(() => window.toggle(false))
  assert.equal(await p.locator('select').inputValue(), '')
  for (let i = 0; i < 3; i++) await p.locator('th button').first().click()
  assert.deepEqual((await events(p)).at(-1), { sort: null, filters: {}, page: 1 })
})
for (const mode of ['rules', 'submit-list'])
  test(mode + ' ignores invalid list moves and preserves unrelated errors', async (t) => {
    const p = await probe(t, mode)
    await p.getByText('submit').click()
    await p.getByRole('group', { name: 'Group' }).waitFor()
    await p.getByText('Choose', { exact: true }).waitFor()
    await p.evaluate(() => window.listActions.add())
    await p.locator('input[name="contacts[1]"]').waitFor()
    await p.evaluate(() => {
      for (const i of [0, NaN, 0.1, -1]) window.listActions.move(i, i === 0 ? 0 : 1)
    })
    await settle(p)
    assert.deepEqual(
      await p.locator('input[name^=contacts]').evaluateAll((els) => els.map((e) => e.value)),
      ['row-0', 'row-1'],
    )
    assert.ok(await p.getByText('Choose', { exact: true }).isVisible())
    if (mode === 'rules') await p.getByText('Too many').waitFor()
    await p.evaluate(() => window.listActions.remove(1))
    await p.getByText('Too many').waitFor({ state: 'hidden' })
    assert.ok(await p.getByText('Choose', { exact: true }).isVisible())
  })
test('prototype close does not tear down a pending child or expose the parent first', async (t) => {
  const p = await probe(t, 'nested')
  await p.locator('dialog dialog[open]').waitFor()
  await p.evaluate(() => {
    const [outer, inner] = document.querySelectorAll('dialog')
    inner.close()
    new MutationObserver(() => window.log.push('toggled')).observe(inner, {
      attributes: true,
      attributeFilter: ['open'],
    })
    HTMLDialogElement.prototype.close.call(outer)
  })
  await p.waitForFunction(() => window.log.includes('refused'))
  await settle(p)
  assert.deepEqual(await events(p), ['refused'])
  await p.getByText('inner', { exact: true }).click()
  await p.evaluate(() => window.resolve(true))
  await p.waitForFunction(
    () =>
      document.querySelector('dialog').matches(':modal') &&
      !document.querySelector('dialog dialog').open,
  )
  assert.ok(!(await events(p)).includes('outer-close'))
})
test('wildcard drop accepts files without MIME metadata too', async (t) => {
  const p = await probe(t, 'wildcard')
  await p.locator('[data-slot=dropzone]').evaluate((el) => {
    const dt = new DataTransfer()
    dt.items.add(new File(['a'], 'a.txt', { type: 'text/plain' }))
    dt.items.add(new File(['b'], 'b'))
    el.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }))
  })
  assert.deepEqual(await events(p), [['a.txt', 'b']])
})
test('gradient presets replace the entire blend and uppercase colors are marked active', async (t) => {
  const p = await probe(t, 'shades')
  const field = p.locator('input').first()
  await field.click()
  const gradient = 'linear-gradient(90deg, #ff0000, #0000ff)'
  assert.equal(await p.getByLabel('#FF0000', { exact: true }).getAttribute('aria-pressed'), 'true')
  await p.getByLabel(gradient).click()
  await p.getByText('结束', { exact: true }).click()
  await p.getByLabel(gradient).click()
  assert.equal(await p.getByText('开始', { exact: true }).getAttribute('aria-pressed'), 'true')
  await p.getByText('确认').click()
  assert.equal(await field.inputValue(), gradient)
})
test('followOutput uses the actual padded scroll range and preserves reading position', async (t) => {
  const p = await probe(t, 'padded')
  const gap = () =>
    p.locator('[data-slot=viewport]').evaluate((v) => v.scrollHeight - v.clientHeight - v.scrollTop)
  assert.equal(await gap(), 0)
  await p.getByText('append').click()
  assert.equal(await gap(), 0)
  await p.locator('[data-slot=viewport]').evaluate((v) => (v.scrollTop -= 15))
  await settle(p)
  await p.getByText('append').click()
  assert.equal(await gap(), 55)
})
test('partial final year page does not repeat or skip years', async (t) => {
  const p = await probe(t, 'far-year')
  await p.locator('input').first().click()
  const years = () =>
    p
      .locator('button[aria-label^="99"]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
  assert.deepEqual(await years(), ['9997', '9998', '9999'])
  await p.getByText('‹', { exact: true }).click()
  assert.equal((await years()).at(-1), '9996')
  await p.getByText('›', { exact: true }).click()
  assert.deepEqual(await years(), ['9997', '9998', '9999'])
})
test('tag paste preserves partial overflow and filterSort only sees matching choices', async (t) => {
  const p = await probe(t, 'tags')
  await p.locator('button').click()
  const input = p.getByRole('combobox')
  await input.fill('a,b,c,d,pending')
  assert.equal(await input.inputValue(), 'd,pending')
  const search = await probe(t, 'sort-query')
  await search.locator('button').click()
  await search.getByRole('combobox').fill('a')
  assert.equal(await search.getByRole('option').count(), 1)
  assert.deepEqual(await events(search), [])
})
test('unrelated renders reuse the infinite scrolling observer', async (t) => {
  const p = await probe(t, 'observers')
  await settle(p)
  await p.evaluate(() => {
    const Native = window.IntersectionObserver
    window.created = 0
    window.IntersectionObserver = class extends Native {
      constructor(...args) {
        super(...args)
        window.created++
      }
    }
  })
  for (const flag of [true, false, true]) {
    await p.evaluate((v) => window.toggle(v), flag)
    await settle(p)
  }
  assert.equal(await p.evaluate(() => window.created), 0)
})
test('inline group and range defaults reset to the latest values without rebinding', async (t) => {
  const p = await probe(t, 'reset-inputs')
  await settle(p)
  await p.evaluate(() => {
    const form = document.querySelector('form')
    for (const method of ['addEventListener', 'removeEventListener']) {
      const old = form[method]
      form[method] = function (type, ...rest) {
        if (type === 'reset') window.log.push(method)
        return old.call(this, type, ...rest)
      }
    }
    window.toggle(true)
  })
  await settle(p)
  await p.locator('#draft').fill('local')
  assert.deepEqual(await events(p), [])
  await p.evaluate(() => document.querySelector('form').reset())
  await settle(p)
  assert.equal(await p.getByRole('checkbox', { name: 'b' }).isChecked(), true)
  assert.equal(await p.locator('[data-slot=picker] > input').first().inputValue(), '2026-01-05')
})
test('dashboard sorts across pages before slicing the result', async (t) => {
  const p = await probe(t, 'dashboard')
  await p.getByText('下一页').click()
  await p.getByText('Nova').waitFor()
  await p.locator('th button').filter({ hasText: '项目' }).click()
  assert.deepEqual(await p.locator('tbody tr').allTextContents(), ['Atlas', 'Luna'])
})
test('uncontrolled page stays clamped on regrowth and sticky header preserves its color', async (t) => {
  const p = await probe(t, 'shrink')
  const bg = () => p.locator('th').evaluate((el) => getComputedStyle(el).backgroundColor)
  const color = await bg()
  await p.getByText('下一页').click()
  await p.getByText('下一页').click()
  await p.getByText('105').waitFor()
  await p.evaluate(() => window.toggle(true))
  await p.getByText('100').waitFor()
  assert.equal(await bg(), color)
  await p.evaluate(() => window.toggle(false))
  await settle(p)
  assert.deepEqual(await p.locator('tbody td').allTextContents(), ['100', '101'])
})
test('tree labels prefer first occurrence and cascader remounts the next branch', async (t) => {
  const p = await probe(t, 'branches')
  const triggers = p.locator('[data-selection-trigger]')
  assert.equal(await triggers.first().innerText(), 'Engineering')
  await triggers.first().click()
  assert.deepEqual(await p.getByRole('option').allTextContents(), ['Engineering', 'Leaf'])
  await p.keyboard.press('Escape')
  for (const branch of ['a', 'b']) {
    await triggers.nth(1).click()
    await p.getByRole('option', { name: branch, exact: true }).click()
    await triggers.nth(2).waitFor()
    assert.equal(await triggers.nth(2).evaluate((el) => el.dataset.old), undefined)
    await triggers.nth(2).evaluate((el) => (el.dataset.old = 'yes'))
  }
})
test('compact joins wrapped input edges even with a custom gap', async (t) => {
  const p = await probe(t, 'compact')
  for (const vertical of [false, true]) {
    await p.evaluate((v) => window.toggle(v), vertical)
    await settle(p)
    const el = p.locator('[data-compact]')
    await el.locator('input').hover()
    assert.deepEqual(
      await el.evaluate((n) => [
        getComputedStyle(n).gap,
        getComputedStyle(n.querySelector('input')).borderRadius,
        getComputedStyle(n.children[1]).zIndex,
      ]),
      ['0px', '0px', '1'],
    )
  }
})
test('programmatic clicks keep dialogs open, pointer backdrop clicks close', async (t) => {
  const p = await probe(t, 'cancel')
  await p.locator('dialog[open]').evaluate((el) => el.click())
  await settle(p)
  assert.equal(await p.locator('dialog[open]').count(), 1)
  await p.mouse.click(5, 5)
  await p.locator('dialog[open]').waitFor({ state: 'detached' })
})
test('context trigger reports expanded state and distinct non-finite toast durations reset', async (t) => {
  const p = await probe(t, 'edge')
  const trigger = p.getByText('context', { exact: true })
  assert.equal(await trigger.getAttribute('aria-haspopup'), 'menu')
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  await trigger.press('Shift+F10')
  await settle(p)
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  await p.locator('[data-slot=toast]').evaluate((el) => (el.dataset.seen = 'true'))
  await p.evaluate(() => window.toggle(true))
  await settle(p)
  assert.equal(await p.locator('[data-slot=toast]').getAttribute('data-seen'), null)
})
test('case-folded disabled option labels cannot be created via Enter or tokens', async (t) => {
  const p = await probe(t, 'disabled')
  await p.locator('button').click()
  const input = p.getByRole('combobox')
  await input.fill('alpha')
  await input.press('Enter')
  await input.fill('alpha,bLuE,')
  assert.deepEqual(await events(p), [['opt2']])
})
test('controlled mentions match at the caret and preserve suffix and focus', async (t) => {
  const p = await probe(t, 'mentions')
  const input = p.locator('input')
  await input.focus()
  await input.press('Home')
  for (let i = 0; i < 5; i++) await input.press('ArrowRight')
  await p.getByText('Alice').click()
  await settle(p)
  assert.deepEqual(await events(p), ['hi @Alice friend'])
  assert.deepEqual(await input.evaluate((el) => [el === document.activeElement, el.selectionStart]), [
    true,
    10,
  ])
})
test('portals observe native dialog ancestors across shadow roots', async (t) => {
  const p = await probe(t, 'shadow')
  if (!(await p.locator('dialog [data-slot=floating-panel]').count()))
    await p.getByText('shadow').click()
  await p.locator('dialog [data-slot=floating-panel]').waitFor()
  await p.locator('dialog').evaluate((el) => el.close())
  await p.locator('[data-slot=floating-panel]').waitFor({ state: 'detached' })
})
test('outlined controls contrast with surface and canvas in each light and dark preset', async (t) => {
  const p = await probe(t, 'borders')
  const ratios = await p.locator('.case').evaluateAll((nodes) => {
    function lum(rgb) {
      return rgb
        .match(/\d+/g)
        .slice(0, 3)
        .reduce((sum, v, i) => {
          const c = Number(v) / 255
          return (
            sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
          )
        }, 0.05)
    }
    return nodes.flatMap((n) =>
      ['canvas', 'surface'].flatMap((base) => {
        n.style.backgroundColor = 'var(--pd-' + base + ')'
        const a = lum(getComputedStyle(n).backgroundColor)
        return Array.from(n.querySelectorAll('input, button'), (el) => {
          const b = lum(getComputedStyle(el).borderColor)
          return Math.max(a, b) / Math.min(a, b)
        })
      }),
    )
  })
  assert.equal(ratios.length, 72)
  assert.ok(Math.min(...ratios) >= 3, String(ratios))
})

test('pending buttons keep dimensions and names, failed avatars show initials once', async (t) => {
  const p = await probe(t, 'pending')
  const avatar = p.getByRole('img', { name: '王小明' })
  await p.getByText('王小', { exact: true }).waitFor()
  assert.equal(await avatar.innerText(), '王小')
  const dimensions = () =>
    p.locator('button').evaluateAll((nodes) => nodes.map((e) => [e.offsetWidth, e.offsetHeight]))
  const before = await dimensions()
  await p.evaluate(() => window.toggle(true))
  await p.getByRole('button', { name: '保存草稿' }).waitFor()
  await p.locator('[aria-busy=true]').first().waitFor()
  assert.equal(await p.locator('button:disabled').count(), 2)
  assert.deepEqual(await dimensions(), before)
  assert.deepEqual(await events(p), ['failed'])
})
test('virtual Select.List reopens at its active row after a deep manual scroll', async (t) => {
  const p = await probe(t, 'long')
  const trigger = p.getByRole('button')
  await trigger.click()
  const box = p.getByRole('listbox')
  await box.evaluate((el) => (el.scrollTop = 20000))
  await p.getByText('Option 500', { exact: true }).waitFor()
  await box.press('Escape')
  await box.waitFor({ state: 'detached' })
  await trigger.click()
  await box.waitFor()
  await settle(p)
  assert.equal(await box.evaluate((el) => el.scrollTop), 0)
  assert.equal(await box.getByRole('option').first().textContent(), 'Option 0')
  assert.ok(await box.getAttribute('aria-activedescendant'))
})
test('disabled Select.List does not expose a missing popup even with controlled open', async (t) => {
  const p = await probe(t, 'disabled-list')
  const trigger = p.getByRole('button')
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  assert.equal(await trigger.getAttribute('aria-controls'), null)
  assert.deepEqual(await events(p), [false])
})
test('dismiss actions do not activate their parent and SpeedDial restores keyboard focus', async (t) => {
  const p = await probe(t, 'actions')
  await p.locator('[data-slot=tag] button').click()
  await p.locator('[data-slot=card] button').press('Enter')
  const trigger = p.getByRole('button', { name: 'Actions' })
  await trigger.press('Enter')
  await p.getByRole('button', { name: 'a', exact: true }).press('Enter')
  assert.deepEqual(await events(p), ['remove', 'dismiss', 'a'])
  assert.equal(await trigger.evaluate((el) => el === document.activeElement), true)
})
test('Pagination normalizes a page after shrink and disables both actions when empty', async (t) => {
  const p = await probe(t, 'actions')
  const previous = p.getByRole('button', { name: '上一页' })
  const next = p.getByRole('button', { name: '下一页' })
  await previous.click()
  assert.deepEqual(await events(p), [2])
  assert.equal(await next.isDisabled(), true)
  await p.evaluate(() => window.toggle(true))
  await settle(p)
  assert.equal(await previous.isDisabled(), true)
  assert.equal(await next.isDisabled(), true)
  assert.match(await p.locator('main').textContent(), /0 \/ 0/)
})
test('Rating keyboard, pointer and drag emit each new value once within bounds', async (t) => {
  const p = await probe(t, 'rating')
  const stars = p.getByRole('button')
  await stars.first().click()
  await stars.first().press('ArrowRight')
  assert.equal(await stars.nth(1).evaluate((el) => el === document.activeElement), true)
  await p.keyboard.press('End')
  await p.keyboard.press('ArrowUp')
  await stars.last().click()
  assert.equal(await p.locator('[aria-pressed=true]').count(), 5)
  await p.keyboard.press('Home')
  const last = await stars.last().boundingBox()
  await stars.first().hover()
  await p.mouse.down()
  await p.mouse.move(last.x + last.width / 2, last.y + last.height / 2)
  await p.mouse.up()
  assert.deepEqual(await events(p), [1, 2, 5, 1, 5])
})
test('Mentions ignores IME confirmation and selects the active user from the keyboard', async (t) => {
  const p = await probe(t, 'mentions')
  const input = p.locator('input')
  await input.fill('hi @')
  await input.dispatchEvent('compositionstart')
  await input.press('Enter')
  assert.equal(await input.inputValue(), 'hi @')
  await input.dispatchEvent('compositionend')
  await input.press('Escape')
  assert.equal(await p.getByText('Alice').count(), 0)
  await input.press('ArrowDown')
  await input.press('ArrowDown')
  await input.press('Enter')
  assert.equal(await input.inputValue(), 'hi @Bob ')
})
test('Segmented exposes an enabled selection when async options arrive', async (t) => {
  const p = await probe(t, 'async-segmented')
  await p.evaluate(() => window.toggle(true))
  const first = p.getByRole('radio', { name: 'a' })
  await first.waitFor()
  assert.ok(await first.isChecked())
  await first.press('Home')
  await first.press('ArrowRight')
  assert.deepEqual(await events(p), ['b'])
})
test('Steps exposes failure and Carousel supports pause, focus and reduced motion', async (t) => {
  const p = await probe(t, 'async-segmented')
  await p.clock.install({ time: new Date('2026-01-02T00:00:00Z') })
  await p.clock.pauseAt(new Date('2026-01-02T00:00:01Z'))
  await p.evaluate(() => window.show('slides'))
  const step = p.locator('[aria-current=step]')
  await step.waitFor()
  assert.equal(await step.getAttribute('data-status'), 'error')
  assert.match(await step.textContent(), /review · 失败/)
  const slide = p.locator('section [aria-live]')
  const toggle = p.locator('[data-carousel-toggle]')
  await toggle.waitFor()
  await p.clock.fastForward(1200)
  assert.equal(await slide.textContent(), 'Second')
  await toggle.press('Enter')
  await p.clock.fastForward(1200)
  assert.equal(await slide.textContent(), 'Second')
  await toggle.press('Enter')
  await p.clock.fastForward(1200)
  assert.equal(await slide.textContent(), 'Third')
  await p.getByRole('button', { name: '上一页' }).focus()
  await p.clock.fastForward(1200)
  assert.equal(await slide.textContent(), 'Third')
  await toggle.press('Enter')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await toggle.waitFor({ state: 'hidden' })
  await p.clock.fastForward(1200)
  assert.equal(await slide.textContent(), 'Third')
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await toggle.waitFor()
  await p.evaluate(() => window.toggle(true))
  await toggle.waitFor({ state: 'hidden' })
  await p.clock.fastForward(1200)
  assert.equal(await slide.textContent(), 'Third')
})
