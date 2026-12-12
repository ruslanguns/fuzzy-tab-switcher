import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import axe from 'axe-core'
import { chromium } from 'playwright'
import { checkAccessibility } from './accessibility.mjs'
import { checkActions } from './actions.mjs'

async function assertHistory(worker, windowId, current, previous) {
  const deadline = Date.now() + 3000
  let recent
  do {
    recent = await worker.evaluate(async (id) => {
      const { fts_tab_toggle } =
        await chrome.storage.local.get('fts_tab_toggle')
      return fts_tab_toggle?.[id]
    }, windowId)
    if (recent?.[0] === current && recent[1] === previous) return
    await new Promise((resolve) => setTimeout(resolve, 20))
  } while (Date.now() < deadline)
  assert.deepEqual(recent?.slice(0, 2), [current, previous])
}

const extension = resolve('dist/chrome')

for (const locale of ['en', 'es', 'ar']) {
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    headless: true,
    locale,
    env: {
      ...process.env,
      LANG: `${{ en: 'en_US', es: 'es_ES', ar: 'ar_SA' }[locale]}.UTF-8`,
    },
    args: [
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
      `--lang=${locale}`,
    ],
    viewport: { width: 500, height: 600 },
    reducedMotion: 'reduce',
  })
  try {
    context.setDefaultTimeout(5000)
    const worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent('serviceworker'))
    const popupUrl = `chrome-extension://${new URL(worker.url()).hostname}/src/popup.html`
    await context.route('https://*.test/**', (route) =>
      route.fulfill({
        contentType: 'text/html; charset=utf-8',
        body: `<title>Project · ${new URL(route.request().url()).hostname.split('.')[0]}</title>`,
      }),
    )
    for (const name of ['design', 'issues', 'docs']) {
      const tab = await context.newPage()
      await tab.goto(`https://${name}.test/`)
    }
    const [windowId, first, second, third] = await worker.evaluate(async () => {
      const tabs = await chrome.tabs.query({ url: 'https://*.test/*' })
      for (const tab of tabs) await chrome.tabs.update(tab.id, { active: true })
      return [tabs[0].windowId, ...tabs.map((tab) => tab.id)]
    })
    await assertHistory(worker, windowId, third, second)
    await worker.evaluate(
      (id) => chrome.tabs.update(id, { active: true }),
      first,
    )
    await assertHistory(worker, windowId, first, third)
    const temporary = await worker.evaluate(
      async () =>
        (await chrome.tabs.create({ active: true, url: 'about:blank' })).id,
    )
    await assertHistory(worker, windowId, temporary, first)
    await worker.evaluate(
      (id) => chrome.tabs.update(id, { active: true }),
      first,
    )
    await assertHistory(worker, windowId, first, temporary)
    await worker.evaluate((id) => chrome.tabs.remove(id), temporary)
    await assertHistory(worker, windowId, first, third)
    const page = await context.newPage()
    page.on('pageerror', (error) => console.error(error))
    await page.addInitScript(() => {
      window.fullQueries = 0
      const query = chrome.tabs.query.bind(chrome.tabs)
      chrome.tabs.query = (filter, ...args) => {
        if (Object.keys(filter).length === 0) window.fullQueries++
        return query(filter, ...args)
      }
    })
    await page.goto(popupUrl)
    const input = page.getByRole('combobox')
    await input.waitFor()
    const label =
      locale === 'es' ? 'Buscar pestañas abiertas' : 'Search open tabs'
    assert.equal(
      await page.locator('html').getAttribute('lang'),
      locale === 'es' ? 'es' : 'en',
    )
    assert.equal(await input.getAttribute('aria-label'), label)
    await page.waitForFunction(() =>
      document.activeElement?.matches('[role=combobox]'),
    )
    const settings = page.getByRole('button', {
      name: locale === 'es' ? 'Configuración' : 'Settings',
    })
    await settings.waitFor()
    await page.waitForFunction(
      () => document.querySelectorAll('kbd').length >= 5,
    )
    if (locale === 'ar') {
      const language = await page.evaluate(() => chrome.i18n.getUILanguage())
      assert.match(language, /^ar/)
      assert.equal(await page.locator('html').getAttribute('dir'), 'ltr')
      const longTitle = `${'إدارة المشروع '.repeat(24)}Project`
      await context
        .pages()
        .find((tab) => tab.url() === 'https://design.test/')
        .evaluate((text) => {
          document.title = text
        }, longTitle)
      await input.fill('المشروع')
      const row = page.getByRole('option')
      await row.waitFor()
      assert.equal(
        await row
          .locator('[dir=auto]')
          .evaluate((el) => getComputedStyle(el).direction),
        'rtl',
      )
      assert.equal(
        await row
          .locator('[dir=ltr]')
          .evaluate((el) => getComputedStyle(el).direction),
        'ltr',
      )
      assert.ok((await row.textContent()).includes(longTitle))
      if (process.env.FTS_SCREENSHOTS)
        await page
          .locator('main')
          .screenshot({ path: 'output/playwright/rtl.png' })
      console.log('Arabic title and English fallback passed')
      continue
    }
    await input.fill('proj')
    const options = page.getByRole('option')
    await options.nth(2).waitFor()
    assert.match(await options.first().textContent(), /Project ·/)
    assert.equal(await options.count(), 3)
    const checkSelected = async (index) => {
      assert.equal(
        await input.getAttribute('aria-activedescendant'),
        await options.nth(index).getAttribute('id'),
      )
      assert.equal(
        await options.nth(index).getAttribute('aria-selected'),
        'true',
      )
    }
    await checkSelected(0)
    const footer = page.locator('footer')
    assert.deepEqual(await footer.locator('kbd').allTextContents(), [
      'Alt+K',
      'Alt+Q',
      'Ctrl+,',
      'Tab',
    ])
    assert.equal(await footer.locator('[title] svg').count(), 4)
    const filterButton = page.locator('button[name=filters]')
    assert.equal(await filterButton.locator('kbd').textContent(), ':')
    assert.ok(
      await input.evaluate(
        (el) => el.parentElement.querySelector('button[name=filters]') !== null,
      ),
    )
    assert.ok((await footer.boundingBox()).height < 50)
    await input.dispatchEvent('keydown', {
      key: ',',
      ctrlKey: true,
      isComposing: true,
    })
    assert.equal(await footer.count(), 1)
    assert.equal(
      await settings.getAttribute('title'),
      locale === 'es' ? 'Configuración (Ctrl+,)' : 'Settings (Ctrl+,)',
    )
    await footer.getByText('© Ruslan Gonzalez').click()
    await page.keyboard.type('ect')
    assert.equal(await input.inputValue(), 'project')
    await footer.getByText('Alt+Q').click()
    await page.keyboard.press('ArrowDown')
    await checkSelected(1)
    await footer.click({ position: { x: 2, y: 2 } })
    await page.keyboard.press('Control+,')
    await page
      .locator('input[name=theme]')
      .first()
      .waitFor({ state: 'attached' })
    await page.keyboard.press('Escape')
    await checkSelected(1)
    assert.equal(await input.inputValue(), 'project')
    assert.ok(await input.evaluate((el) => el === document.activeElement))
    for (const command of ['actions', 'filters']) {
      await page.locator(`button[name=${command}]`).click()
      await page.locator('#palette-help').click()
      await page.keyboard.press('ArrowDown')
      assert.equal(
        await input.getAttribute('aria-activedescendant'),
        command === 'actions' ? 'choice-pinTab' : 'choice-muted',
      )
      await page.keyboard.type('xyz')
      assert.equal(await input.inputValue(), 'xyz')
      await page.keyboard.press('Escape')
      await checkSelected(1)
    }
    await input.fill('proj')
    await input.press('ArrowUp')
    await checkSelected(2)
    await input.press('Tab')
    await page.locator('[aria-controls=choices]').waitFor()
    await page.keyboard.press('Tab')
    assert.ok(
      await filterButton.evaluate((el) => el === document.activeElement),
    )
    await page.keyboard.press('Tab')
    assert.ok(await settings.evaluate((el) => el === document.activeElement))
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('ArrowDown')
    await checkSelected(0)
    await input.press('Tab')
    await page.keyboard.press('Escape')
    await page.keyboard.press('ArrowDown')
    await checkSelected(1)
    const selected = await input.getAttribute('aria-activedescendant')
    const firstOption = await options.first().getAttribute('id')
    const firstUrl = await worker.evaluate(
      async (id) => (await chrome.tabs.get(id)).url,
      Number(firstOption.slice(4)),
    )
    const changed = context.pages().find((tab) => tab.url() === firstUrl)
    const title = await changed.title()
    await changed.evaluate(() => {
      document.title = 'Unrelated'
    })
    await options.nth(2).waitFor({ state: 'detached' })
    await checkSelected(0)
    assert.equal(await input.getAttribute('aria-activedescendant'), selected)
    await changed.evaluate((original) => {
      document.title = original
    }, title)
    await options.nth(2).waitFor()
    await checkSelected(1)
    const created = await worker.evaluate(() =>
      chrome.tabs.create({ active: false, url: 'https://proj-extra.test/' }),
    )
    await options.nth(3).waitFor()
    await worker.evaluate((id) => chrome.tabs.remove(id), created.id)
    await options.nth(3).waitFor({ state: 'detached' })
    assert.equal(await input.getAttribute('aria-activedescendant'), selected)
    assert.equal(await page.evaluate(() => window.fullQueries), 1)
    await input.fill('project')
    await checkSelected(0)
    await page.evaluate(axe.source)
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.waitForFunction(
        (dark) => document.documentElement.classList.contains('dark') === dark,
        colorScheme === 'dark',
      )
      await checkAccessibility(page)
      if (process.env.FTS_SCREENSHOTS)
        await page.locator('main').screenshot({
          path: `output/playwright/${locale}-${colorScheme}.png`,
        })
    }
    await input.dispatchEvent('keydown', {
      key: 'ArrowDown',
      isComposing: true,
    })
    await input.dispatchEvent('keydown', { key: 'Tab', ctrlKey: true })
    await checkSelected(0)
    const cdp = await context.newCDPSession(page)
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
    })
    const solid = await page.locator('main').evaluate((main) => {
      const style = getComputedStyle(main)
      const { Color } = window.axe.commons.color
      return [
        new Color().parseString(style.backgroundColor).alpha,
        style.backdropFilter,
      ]
    })
    assert.deepEqual(solid, [1, 'none'])
    await cdp.detach()
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    const selectedStyle = await options.first().evaluate((el) => {
      const style = getComputedStyle(el)
      return [style.outlineStyle, style.transitionDuration]
    })
    assert.deepEqual(selectedStyle, ['solid', '0s'])
    await page.emulateMedia({ forcedColors: 'none', reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 320, height: 480 })
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    if (process.env.FTS_SCREENSHOTS)
      await page
        .locator('main')
        .screenshot({ path: `output/playwright/${locale}-zoom.png` })
    assert.ok((await input.boundingBox()).width > 160)
    assert.ok((await page.getByRole('listbox').boundingBox()).height > 90)
    await settings.scrollIntoViewIfNeeded()
    assert.ok(await settings.isVisible())
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    await page.evaluate(() => {
      document.documentElement.style.fontSize = ''
    })
    await page.setViewportSize({ width: 500, height: 600 })
    if (locale === 'en') await checkActions(page, worker)
    await input.fill('zzzzzzz')
    assert.equal(await input.getAttribute('aria-activedescendant'), null)
    assert.equal(await input.getAttribute('aria-expanded'), 'false')
    await input.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    assert.ok(await settings.evaluate((el) => el === document.activeElement))
    await page.keyboard.press('Enter')
    await checkSettings(page, locale)
    const [manager] = await Promise.all([
      context.waitForEvent('page'),
      page
        .getByRole('button', {
          name: locale === 'es' ? 'Configurar atajos' : 'Manage shortcuts',
        })
        .click(),
    ])
    await manager.waitForURL('chrome://extensions/shortcuts')
    await manager.close()
    await page.bringToFront()
    await page.keyboard.press('Escape')
    await input.fill('issues')
    await checkSelected(0)
    await Promise.all([page.waitForEvent('close'), page.keyboard.down('Enter')])
    const [active] = await worker.evaluate(() =>
      chrome.tabs.query({ active: true, lastFocusedWindow: true }),
    )
    assert.equal(active.url, 'https://issues.test/')
    console.log(
      `${locale} keyboard, activation and accessibility checks passed`,
    )
  } finally {
    await context.close()
  }
}

async function checkSettings(page, locale) {
  const es = locale === 'es'
  const button = (en, spanish) =>
    page.getByRole('button', { name: es ? spanish : en, exact: true })
  const settings = page.getByRole('button', {
    name: es ? /^Configuración/ : /^Settings/,
  })
  const back = button('Back to search', 'Volver al buscador')
  const screen = async (name) => {
    await checkAccessibility(page)
    if (process.env.FTS_SCREENSHOTS)
      await page
        .locator('main')
        .screenshot({ path: `output/playwright/${locale}-${name}.png` })
  }
  await back.waitFor()
  await page.waitForFunction(() => document.activeElement?.tagName === 'BUTTON')
  await screen('appearance')
  assert.equal(await page.locator('main select').count(), 0)
  const system = page.locator('input[name=theme][value=system]')
  await system.press('ArrowRight')
  assert.ok(await page.locator('input[name=theme][value=light]').isChecked())
  await page.keyboard.press('ArrowLeft')
  assert.ok(await system.isChecked())
  await page.setViewportSize({ width: 320, height: 480 })
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  )
  await page.locator('input[name=showShortcuts]').scrollIntoViewIfNeeded()
  await page.evaluate(() => {
    document.documentElement.style.fontSize = ''
  })
  await page.setViewportSize({ width: 500, height: 600 })
  await page.locator('input[value=light] + span').click()
  await page.waitForFunction(() =>
    document.documentElement.classList.contains('light'),
  )
  await page
    .locator(`input[name=language][value=${es ? 'en' : 'es'}] + span`)
    .click()
  await page.waitForFunction(
    (lang) => document.documentElement.lang === lang,
    es ? 'en' : 'es',
  )
  await page.locator('input[name=language][value=auto] + span').click()
  await page.locator('input[name=compact]').check()
  if (process.env.FTS_SCREENSHOTS) {
    await back.click()
    await page.getByRole('combobox').fill('project')
    await page
      .locator('main')
      .screenshot({ path: `output/playwright/${locale}-compact.png` })
    await page.getByRole('combobox').fill('zzzzzzz')
    await settings.click()
  }
  await page.locator('input[name=showUrls]').uncheck()
  await button('Search', 'Búsqueda').click()
  const forms = page.getByRole('form')
  await forms.first().getByRole('textbox').first().fill('bug')
  await forms.first().getByRole('textbox').last().fill('issues.test')
  await forms.first().getByRole('button').first().click()
  await forms.last().getByRole('textbox').fill('docs.test')
  await forms.last().getByRole('button').first().click()
  await page.getByText('docs.test', { exact: true }).waitFor()
  await screen('search')
  await page.keyboard.press('Escape')
  const input = page.getByRole('combobox')
  await input.waitFor()
  assert.equal(await input.inputValue(), 'zzzzzzz')
  await input.fill('proj')
  const options = page.getByRole('option')
  assert.equal(await options.count(), 2)
  assert.equal(await options.first().locator('[dir=ltr]').count(), 0)
  await input.fill('bug')
  assert.equal(await options.count(), 1)
  assert.match(await options.first().textContent(), /issues/)
  await page.reload()
  await page.evaluate(axe.source)
  await input.fill('bug')
  await options.first().waitFor()
  assert.match(await options.first().textContent(), /issues/)
  assert.equal(await options.first().locator('[dir=ltr]').count(), 0)
  await settings.click()
  await button('Restore defaults', 'Restablecer ajustes').click()
  await button('Cancel', 'Cancelar').waitFor()
  await page.keyboard.press('Escape')
  await button('Restore defaults', 'Restablecer ajustes').waitFor()
  assert.ok(await page.locator('input[name=compact]').isChecked())
  await button('Restore defaults', 'Restablecer ajustes').click()
  await button('Reset', 'Restablecer').click()
  assert.ok(await page.locator('input[name=showUrls]').isChecked())
  await button('Keyboard', 'Teclado').click()
  await screen('keyboard')
  await page.locator('input[name=tabMode][value=tabResults] + span').click()
  await back.click()
  await page.getByRole('combobox').fill('project')
  await page.getByRole('combobox').press('Tab')
  assert.equal(
    await page.getByRole('option').nth(1).getAttribute('aria-selected'),
    'true',
  )
  await settings.click()
  await button('Keyboard', 'Teclado').click()
  await page.locator('input[name=tabMode][value=tabControls] + span').click()
  await back.click()
  await page.getByRole('combobox').fill('project')
  await page.getByRole('combobox').press('Tab')
  assert.ok(
    await page
      .locator('button[name=filters]')
      .evaluate((el) => el === document.activeElement),
  )
  await page.keyboard.press('Tab')
  assert.ok(await settings.evaluate((el) => el === document.activeElement))
  await settings.click()
  await button('Keyboard', 'Teclado').click()
}
