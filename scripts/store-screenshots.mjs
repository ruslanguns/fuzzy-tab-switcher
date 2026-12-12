import { mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { capturePromos } from './store-promo.mjs'

const root = resolve(import.meta.dirname, '..')
const extension = resolve(root, 'dist/chrome')
const output = resolve(root, 'store/screenshots')

const samples = [
  {
    host: 'atlas-design.test',
    title: {
      en: 'Project Atlas · Design review',
      es: 'Proyecto Atlas · Revisión de diseño',
    },
  },
  {
    host: 'atlas-roadmap.test',
    title: {
      en: 'Project Atlas · Product roadmap',
      es: 'Proyecto Atlas · Hoja de ruta',
    },
  },
  {
    host: 'atlas-launch.test',
    title: {
      en: 'Project Atlas · Launch checklist',
      es: 'Proyecto Atlas · Lista de lanzamiento',
    },
  },
  {
    host: 'atlas-research.test',
    title: {
      en: 'Project Atlas · Research notes',
      es: 'Proyecto Atlas · Notas de investigación',
    },
  },
  {
    host: 'studio.test',
    title: {
      en: 'Studio workspace · Figma',
      es: 'Espacio de estudio · Figma',
    },
  },
  {
    host: 'inbox.test',
    title: {
      en: 'Support inbox · Gmail',
      es: 'Bandeja de soporte · Gmail',
    },
  },
  {
    host: 'focus.test',
    title: {
      en: 'Focus playlist · Spotify',
      es: 'Lista de concentración · Spotify',
    },
  },
]

const copy = {
  en: {
    eyebrow: 'FUZZY TAB SWITCHER',
    search: {
      headline: 'Find a tab in seconds',
      description:
        'Search by title, URL, or domain—and keep your hands on the keyboard.',
    },
    actions: {
      headline: 'Act on any tab',
      description:
        'Press Tab to pin, mute, move, or close the tab you have selected.',
    },
  },
  es: {
    eyebrow: 'FUZZY TAB SWITCHER',
    search: {
      headline: 'Encuentra una pestaña en segundos',
      description:
        'Busca por título, URL o dominio y mantén las manos en el teclado.',
    },
    actions: {
      headline: 'Gestiona cualquier pestaña',
      description:
        'Pulsa Tab para fijar, silenciar, mover o cerrar la pestaña seleccionada.',
    },
  },
}

async function openExtension(locale) {
  const launchOptions = {
    headless: true,
    locale,
    colorScheme: 'light',
    reducedMotion: 'reduce',
    viewport: { width: 1280, height: 800 },
    args: [
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
      `--lang=${locale}`,
    ],
  }
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH)
    launchOptions.executablePath =
      process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
  const context = await chromium.launchPersistentContext('', launchOptions)
  context.setDefaultTimeout(10000)
  await context.route('https://*.test/**', async (route) => {
    const url = new URL(route.request().url())
    const sample = samples.find((item) => item.host === url.hostname)
    await route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: `<!doctype html><title>${sample?.title[locale] || 'Fixture tab'}</title>`,
    })
  })

  const worker =
    context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'))
  for (const sample of samples) {
    const tab = await context.newPage()
    await tab.goto(`https://${sample.host}/`)
  }
  const popupUrl = `chrome-extension://${new URL(worker.url()).hostname}/src/popup.html`
  const popup = await context.newPage()
  await popup.goto(popupUrl)
  await popup.getByRole('combobox').waitFor()
  return { context, popup }
}

async function installFrame(page, locale, mode) {
  await page.evaluate(
    ({ text }) => {
      const app = document.querySelector('#app')
      const main = app?.querySelector('main')
      if (!app || !main) throw new Error('Popup main element was not rendered')

      document.documentElement.style.fontSize = '17px'
      document.body.style.cssText = `
        width: 1280px;
        height: 800px;
        margin: 0;
        overflow: hidden;
        color: #172033;
        background:
          radial-gradient(circle at 88% 6%, rgba(114, 139, 255, .18), transparent 28%),
          radial-gradient(circle at 0% 100%, rgba(97, 209, 178, .14), transparent 34%),
          linear-gradient(135deg, #f8fbff 0%, #edf4ff 52%, #f5fbf8 100%);
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      `
      app.style.cssText = `
        box-sizing: border-box;
        display: grid;
        grid-template-columns: minmax(330px, 1fr) minmax(580px, 680px);
        align-items: center;
        gap: 72px;
        width: 100%;
        height: 100%;
        padding: 72px 92px;
      `

      const textBlock = document.createElement('section')
      textBlock.setAttribute('aria-label', text.eyebrow)
      textBlock.style.cssText = 'max-width: 430px; padding-bottom: 24px;'
      textBlock.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:28px;color:#5266d9;font-size:12px;font-weight:800;letter-spacing:.16em">
          <img alt="" src="${chrome.runtime.getURL('icons/128.png')}" style="width:36px;height:36px;border-radius:10px;box-shadow:0 6px 18px rgba(67,82,170,.2)" />
          <span>${text.eyebrow}</span>
        </div>
        <h1 style="margin:0;color:#111a2e;font-size:48px;line-height:1.04;letter-spacing:-.045em;font-weight:760">${text.headline}</h1>
        <p style="margin:24px 0 0;color:#526078;font-size:18px;line-height:1.55;letter-spacing:-.01em">${text.description}</p>
      `

      main.style.setProperty('--popup-width', '680px')
      main.style.setProperty('--popup-height', '620px')
      main.style.width = '680px'
      main.style.maxHeight = '620px'
      main.style.border = '1px solid rgba(111, 130, 179, .22)'
      main.style.borderRadius = '22px'
      main.style.overflow = 'hidden'
      main.style.boxShadow =
        '0 28px 70px rgba(54, 74, 124, .18), 0 4px 14px rgba(54, 74, 124, .08)'
      main.style.backgroundColor = 'rgba(255, 255, 255, .94)'
      main.style.backdropFilter = 'blur(18px)'
      app.replaceChildren(textBlock, main)
    },
    { locale, mode, text: { ...copy[locale], ...copy[locale][mode] } },
  )
}

async function activateSearch(page, locale) {
  const input = page.getByRole('combobox')
  await input.fill(locale === 'es' ? 'proyecto' : 'project')
  await page.getByRole('option').nth(3).waitFor()
  await page.evaluate(() => document.activeElement?.blur())
}

async function captureLocale(locale, promo = false) {
  const { context, popup } = await openExtension(locale)
  try {
    await activateSearch(popup, locale)
    if (promo) return await capturePromos(popup)
    await installFrame(popup, locale, 'search')
    await popup.screenshot({
      path: join(output, locale, 'search.png'),
      animations: 'disabled',
    })

    await popup.locator('button[name=actions]').click()
    await popup.locator('#choices').waitFor()
    await popup.getByRole('option').first().waitFor()
    await popup.evaluate(() => document.activeElement?.blur())
    await installFrame(popup, locale, 'actions')
    await popup.screenshot({
      path: join(output, locale, 'actions.png'),
      animations: 'disabled',
    })
  } finally {
    await context.close()
  }
}

if (!process.argv.includes('--promo-only')) {
  for (const locale of ['en', 'es']) {
    await mkdir(join(output, locale), { recursive: true })
    await captureLocale(locale)
  }
}
await captureLocale('en', true)
console.log('Generated store graphics in store/')
