import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import axe from 'axe-core'
import { chromium } from 'playwright'

const extension = resolve('dist/chrome')

for (const locale of ['en', 'es']) {
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    headless: true,
    locale,
    env: {
      ...process.env,
      LANG: locale === 'es' ? 'es_ES.UTF-8' : 'en_US.UTF-8',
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
    const page = await context.newPage()
    page.on('pageerror', (error) => console.error(error))
    await page.goto(popupUrl)
    const input = page.getByRole('combobox')
    await input.waitFor()
    const label =
      locale === 'es' ? 'Buscar pestañas abiertas' : 'Search open tabs'
    assert.equal(await page.locator('html').getAttribute('lang'), locale)
    assert.equal(await input.getAttribute('aria-label'), label)
    await page.waitForFunction(() =>
      document.activeElement?.matches('[role=combobox]'),
    )
    await input.fill('proj')
    const options = page.getByRole('option')
    await options.nth(2).waitFor()
    assert.match(await options.first().innerText(), /Project ·/)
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
    await input.press('ArrowUp')
    await checkSelected(2)
    await input.press('Tab')
    assert.ok(
      await page
        .getByRole('button')
        .evaluate((el) => el === document.activeElement),
    )
    await page.keyboard.press('Shift+Tab')
    await input.press('ArrowDown')
    await checkSelected(0)
    await input.press('Tab')
    await checkSelected(1)
    await input.fill('project')
    await checkSelected(0)
    await page.evaluate(axe.source)
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.waitForFunction(
        (dark) => document.documentElement.classList.contains('dark') === dark,
        colorScheme === 'dark',
      )
      const violations = await page.evaluate(async () => {
        const { violations } = await window.axe.run(document, {
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
          },
        })
        return violations.map((v) => [
          v.id,
          v.nodes.map((n) => [n.target, n.failureSummary]),
        ])
      })
      assert.deepEqual(violations, [])
      if (process.env.FTS_SCREENSHOTS)
        await page.locator('main').screenshot({
          path: `output/playwright/${locale}-${colorScheme}.png`,
        })
    }
    await input.fill('zzzzzzz')
    assert.equal(await input.getAttribute('aria-activedescendant'), null)
    assert.equal(await input.getAttribute('aria-expanded'), 'false')
    await input.fill('issues')
    await checkSelected(0)
    await Promise.all([page.waitForEvent('close'), input.press('Enter')])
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
