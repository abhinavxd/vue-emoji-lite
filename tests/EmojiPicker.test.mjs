import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { launch } from '../scripts/browser.mjs'

let browser

before(async () => {
  browser = await launch()
})
after(() => browser?.close())

// Load the packaged ESM and CSS in a form without a running dev server.
async function mount(t) {
  const page = await browser.newPage({ viewport: { width: 340, height: 600 } })
  t.after(() => page.close())
  page.setDefaultTimeout(3000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  t.after(() => assert.deepEqual(errors, []))
  await page.route('http://picker.test/**', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html>
    <script type="importmap">{"imports":{"vue":"/vue.js"}}</script>
    <link rel="stylesheet" href="/style.css">
    <form><div id="app"></div></form>`
      })
    const assets = {
      '/vue.js': 'node_modules/vue/dist/vue.runtime.esm-browser.prod.js',
      '/style.css': 'dist/style.css',
      '/index.js': 'dist/index.js'
    }
    return assets[path] ? route.fulfill({ path: assets[path] }) : route.abort()
  })
  await page.goto('http://picker.test/')
  await page.evaluate(async () => {
    const { createApp } = await import('vue')
    const { default: Picker } = await import('/index.js')
    window.picks = []
    window.closeRequested = false
    createApp(Picker, {
      autofocus: true,
      onSelect: (emoji) => window.picks.push(emoji),
      onClose: () => (window.closeRequested = true)
    }).mount('#app')
  })
  return page
}

test('search matches names, aliases, keywords and pasted variants', async (t) => {
  const page = await mount(t)
  const input = page.getByRole('combobox')
  const cases = [
    ['space', '🚀'],
    ['NASA', '🚀'],
    ['Rocket', '🚀'],
    ['thumbsup', '👍'],
    ['grinning_face', '😀'],
    ['+1', '👍'],
    ['-1', '👎'],
    ['👋🏽', '👋🏽'],
    ['👩🏿‍❤️‍💋‍👨🏿', '👩🏿‍❤️‍💋‍👨🏿'],
    ['❤️', '❤️']
  ]
  for (const [term, emoji] of cases) {
    await input.fill(term)
    const hit = page.getByRole('option').filter({ hasText: new RegExp('^' + emoji + '$', 'u') })
    await hit.first().click()
    assert.equal(await page.evaluate(() => window.picks.at(-1)), emoji, term)
  }
  await input.fill('notanemoji')
  await page.getByRole('status').waitFor()
  await input.press('Enter')
  assert.equal(await page.evaluate(() => window.picks.length), cases.length)
  await input.press('Escape')
  assert.equal(await input.inputValue(), '')
  await input.press('Escape')
  assert.equal(await page.evaluate(() => window.closeRequested), true)
})

test('all tone buttons change the character emitted by Enter', async (t) => {
  const page = await mount(t)
  const input = page.getByRole('combobox')
  await input.fill('thumbs up')
  const tones = page.getByRole('group', { name: 'Skin tone' }).getByRole('button')
  for (let i = 0; i < 6; i++) {
    await tones.nth(i).click()
    await input.press('Enter')
  }
  assert.deepEqual(await page.evaluate(() => window.picks), ['👍', '👍🏻', '👍🏼', '👍🏽', '👍🏾', '👍🏿'])
})

test('scrolling, category jumps and keyboard navigation keep a bounded grid', async (t) => {
  const page = await mount(t)
  const input = page.getByRole('combobox')
  const options = page.getByRole('option')
  assert.equal(await options.count(), 64)
  await input.press('ArrowDown')
  await input.press('ArrowRight')
  await input.press('Enter')
  assert.deepEqual(await page.evaluate(() => window.picks), ['😃'])
  for (let i = 0; i < 12; i++) await input.press('ArrowDown')
  await page.locator('[role=option][aria-selected=true]').waitFor()
  await input.fill('cat')
  await page.getByRole('button', { name: 'Flags', exact: true }).click()
  await page.getByText('Flags', { exact: true }).waitFor()
  const view = page.getByRole('listbox')
  await view.evaluate((el) => (el.scrollTop = el.scrollHeight))
  await page.locator('[aria-posinset="1870"]').waitFor()
  assert.ok((await options.count()) <= 80)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await input.fill('rocket')
  await input.press('Enter')
  assert.equal(await page.evaluate(() => window.picks.at(-1)), '🚀')
})
