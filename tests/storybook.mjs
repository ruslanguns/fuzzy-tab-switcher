import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import axe from 'axe-core'
import { chromium } from 'playwright'
import { checkAccessibility } from './accessibility.mjs'

const site = resolve('storybook-static')
const base = 'https://catalog.test/fuzzy-tab-switcher/'
const { entries } = JSON.parse(
  await readFile(resolve(site, 'index.json'), 'utf8'),
)
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
})
try {
  const page = await browser.newPage({
    viewport: { width: 840, height: 720 },
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/*', async (route) => {
    const url = route.request().url().split('?')[0]
    if (!url.startsWith(base)) return route.abort()
    const path = resolve(site, url.slice(base.length) || 'index.html')
    assert.ok(path.startsWith(site + sep))
    await route.fulfill({ path }).catch(() => route.fulfill({ status: 404 }))
  })
  const story = async (id, globals = '') => {
    assert.equal(entries[id]?.type, 'story', id)
    // Playwright runs axe explicitly. Avoid a concurrent scan by the addon.
    await page.goto(
      `${base}iframe.html?viewMode=story&id=${id}&globals=a11y.manual:!true;${globals}`,
    )
    await page.locator('#storybook-root .specimen > *').first().waitFor()
    assert.deepEqual(errors, [])
  }

  const capture = async (name) => {
    if (process.env.FTS_SCREENSHOTS)
      await page.screenshot({ path: `output/playwright/storybook-${name}.png` })
  }
  const stories = Object.values(entries).filter(
    (entry) => entry.type === 'story',
  )
  for (const { id } of stories) {
    await story(id)
    if (
      ['screens-switcher--filter-picker', 'screens-switcher--actions'].includes(
        id,
      )
    )
      await page.locator('[aria-controls=choices]').waitFor()
    await page.evaluate(axe.source)
    await checkAccessibility(page, '#storybook-root')
    if (id === 'foundations-tokens--colors') await capture('tokens')
    if (id === 'screens-settings--appearance') await capture('settings')
    if (id === 'screens-switcher--five-hundred') {
      assert.ok((await page.getByRole('option').count()) <= 41)
      const input = page.getByRole('combobox')
      await input.press('ArrowUp')
      const last = page.locator('[aria-posinset="500"]')
      assert.equal(await last.getAttribute('aria-setsize'), '500')
      assert.equal(
        await input.getAttribute('aria-activedescendant'),
        await last.getAttribute('id'),
      )
      await last.waitFor()
    }
  }
  console.log(`${stories.length} stories rendered and checked with axe`)
  await story('screens-switcher--fifty', 'theme:dark;language:es')
  const popup = page.getByRole('main')
  const bounds = await popup.boundingBox()
  assert.ok(bounds.width <= 450 && bounds.height <= 500)
  const results = popup.getByRole('listbox')
  const visibleRows = await results.evaluate((list) => {
    const { top, bottom } = list.getBoundingClientRect()
    return [...list.querySelectorAll('[role=option]')].filter((option) => {
      const rect = option.getBoundingClientRect()
      return rect.top >= top && rect.bottom <= bottom
    }).length
  })
  assert.ok(visibleRows >= 8, `Only ${visibleRows} full results visible`)
  if (process.env.FTS_SCREENSHOTS)
    await popup.screenshot({ path: 'output/playwright/storybook-fifty.png' })
  for (const label of [
    'Fijada',
    'Reproduciendo audio',
    'Silenciada',
    'En reposo',
  ]) {
    const row = results.getByRole('option', { name: new RegExp(label) }).first()
    await row.getByTitle(label).locator('svg').waitFor()
  }
  await page.getByRole('button', { name: 'Configuración' }).click()
  await page.locator('input[name=showIndicators]').uncheck()
  await page.keyboard.press('Escape')
  await results.waitFor()
  assert.equal(await results.locator('[title] svg').count(), 0)
  await story('screens-switcher--playground', 'theme:dark;language:es')
  await page.locator('html.dark[lang=es]').waitFor()
  await page.keyboard.type(':')
  await capture('filters')
  await page.keyboard.type('sonido')
  await page.keyboard.press('Enter')
  await page
    .getByRole('button', { name: /Quitar filtro · Con sonido/ })
    .waitFor()
  assert.equal(await page.getByRole('option').count(), 1)
  await page.keyboard.type('>silenciar')
  await page.keyboard.press('Enter')
  await page
    .getByRole('combobox', { name: 'Buscar pestañas abiertas' })
    .waitFor()
  const muted = page.getByRole('option', { name: /Fijada.*Silenciada/ })
  await muted.getByTitle('Silenciada').waitFor()
  assert.equal(await muted.getByTitle('Reproduciendo audio').count(), 0)
  await page.keyboard.press('Tab')
  await page.locator('[name=muteTab]').getByText('Activar sonido').waitFor()
  await story('screens-switcher--matches', 'theme:dark;language:es')
  await page.locator('html.dark[lang=es]').waitFor()
  await page.evaluate(axe.source)
  await checkAccessibility(page, '#storybook-root')
  await capture('matches')
  const input = page.getByRole('combobox', { name: 'Buscar pestañas abiertas' })
  assert.equal(await page.getByRole('option').count(), 3)
  await input.press('ArrowDown')
  await input.press('Enter')
  await page.getByText('Simulación · Abrir https://docs.test/').waitFor()
  await page.getByRole('button', { name: 'Configuración' }).click()
  await page.locator('input[name=showIcons]').uncheck()
  await page.locator('input[name=language][value=en] + span').click()
  await page.getByRole('button', { name: 'Back to search' }).press('Escape')
  const search = page.getByRole('combobox', { name: 'Search open tabs' })
  await search.fill('docs')
  assert.equal(await page.getByRole('option').count(), 1)
  assert.equal(await page.locator('[role=option] img').count(), 0)
  await story('screens-switcher--sources')
  await search.press('Enter')
  await page.getByRole('button', { name: 'Allow · Bookmarks' }).click()
  await page.getByText('Demo · bookmarks').waitFor()
  await page.evaluate(axe.source)
  await checkAccessibility(page, '#storybook-root')
  await page.keyboard.press('ArrowDown')
  assert.equal(
    await page
      .locator('[aria-controls=links]')
      .getAttribute('aria-activedescendant'),
    'link-1',
  )
  await page.keyboard.press('Enter')
  await page
    .locator('.sample')
    .filter({ hasText: 'https://bookmarks.test/project' })
    .waitFor()
  await search.press('Enter')
  await page.getByText('Demo · bookmarks').waitFor()
  await page.getByRole('button', { name: 'Revoke · Bookmarks' }).click()
  await page.getByText('Demo · bookmarks').waitFor({ state: 'detached' })
  await page.keyboard.press('Escape')
  await search.fill('project')
  await search.press('Tab')
  await page.evaluate(axe.source)
  await checkAccessibility(page, '#storybook-root')
  await capture('actions')
  await page.locator('button[name=duplicateTab]').click()
  await search.fill(':duplicates')
  assert.equal(await page.getByRole('option').count(), 2)
  await search.press('Tab')
  await page.locator('button[name=cleanDuplicates]').click()
  await page.getByRole('button', { name: /Confirm closure · 1/ }).click()
  await page.getByText('Done', { exact: true }).waitFor()
  await story('screens-switcher--retry')
  await page.getByRole('button', { name: 'Retry' }).click()
  await search.waitFor()

  await story('screens-settings--keyboard', 'theme:dark;language:es')
  await page.locator('button[name=quickSwitch]').click()
  const key = page.locator('input[name=shortcutKey]')
  await key.press('Escape')
  await page.locator('button[name=quickSwitch][aria-expanded=false]').waitFor()
  await page.locator('button[name=quickSwitch]').click()
  await page.locator('input[name=modifier][value="Alt+Command"] + span').click()
  await key.fill('k')
  await key.press('Enter')
  await page.getByText('La otra acción ya usa este atajo.').waitFor()
  await page.locator('input[name=modifier][value=Command] + span').click()
  await key.fill('!')
  await key.press('Enter')
  await page.getByText(/Introduce una letra/).waitFor()
  await key.fill('j')
  await page.evaluate(axe.source)
  await checkAccessibility(page, '#storybook-root')
  await capture('keyboard-editor')
  await key.press('Enter')
  await page.getByText(/Vista previa actualizada/).waitFor()
  await page.locator('main kbd').getByText('J', { exact: true }).waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('combobox').waitFor()
  await page.getByText('⌘J', { exact: true }).waitFor()
  await page.keyboard.press('Meta+,')
  await page.getByRole('heading', { name: 'Configuración' }).waitFor()

  await page.setViewportSize({ width: 1320, height: 960 })
  await page.goto(base)
  const canvas = page.frameLocator('#storybook-preview-iframe')
  await canvas.getByRole('combobox').waitFor()
  await page.getByRole('tab', { name: /Accessibility/ }).waitFor()
  await capture('catalog')
  await page.locator('#control-count').selectOption({ label: '50' })
  await canvas.getByText('50 tabs', { exact: true }).waitFor()
  await page.goto(`${base}?path=/docs/components-shortcut--docs`)
  await canvas
    .getByText(/An empty browser binding/)
    .first()
    .waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'Keyboard, settings, Controls and Docs passed under the Pages prefix',
  )
} finally {
  await browser.close()
}
