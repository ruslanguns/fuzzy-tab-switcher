import assert from 'node:assert/strict'
import {
  appendFile,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { By, Key, until, error as webdriverError } from 'selenium-webdriver'
import firefox from 'selenium-webdriver/firefox.js'
import safari from 'selenium-webdriver/safari.js'
import { servePopup } from './popup-fixture.mjs'

const target = process.argv[2]
assert.ok(['firefox', 'safari'].includes(target))
const manifest = JSON.parse(
  await readFile(`dist/${target}/manifest.json`, 'utf8'),
)
function startFirefox() {
  const options = new firefox.Options()
    .addArguments('-headless')
    .setPreference('intl.locale.requested', 'en-US')
  if (process.env.FIREFOX_BIN) options.setBinary(process.env.FIREFOX_BIN)
  const service = new firefox.ServiceBuilder(process.env.GECKODRIVER).build()
  return firefox.Driver.createSession(options, service)
}

async function startSafari() {
  const driver = safari.Driver.createSession()
  try {
    await driver.getSession()
    return driver
  } catch (error) {
    // Selenium stops the failed driver service before rejecting the session.
    if (
      !(error instanceof webdriverError.SessionNotCreatedError) ||
      !error.message.includes('timed out while connecting to a Safari instance')
    ) {
      throw error
    }
    console.warn('Safari startup timed out. Retrying once.')
    const retry = safari.Driver.createSession()
    await retry.getSession()
    return retry
  }
}

const driver = target === 'firefox' ? startFirefox() : await startSafari()
const find = (selector) =>
  driver.wait(until.elementLocated(By.css(selector)), 10000)
const click = async (selector) => (await find(selector)).click()
const check = async (expression) =>
  driver.wait(
    () => driver.executeScript(`return Boolean(${expression})`),
    8000,
    expression,
  )
const option = async (name, value) => {
  const selector = `input[name="${name}"][value="${value}"]`
  await click(`${selector} + span`)
  assert.ok(await (await find(selector)).isSelected())
}
const screen = async (name) => {
  if (!process.env.FTS_SCREENSHOTS) return
  await mkdir('output/playwright', { recursive: true })
  const png = await driver.takeScreenshot()
  await writeFile(
    `output/playwright/${target}-${name}.png`,
    Buffer.from(png, 'base64'),
  )
}

async function testInstalledAddon() {
  const addon = await mkdtemp(resolve(tmpdir(), 'fts-addon-'))
  try {
    await cp('dist/firefox', addon, { recursive: true })
    // WebDriver cannot execute scripts on moz-extension pages. Run the
    // assertions inside a disposable copy and report via its URL fragment.
    await appendFile(
      resolve(addon, 'background.js'),
      "\nglobalThis.browser.tabs.create({url:globalThis.browser.runtime.getURL('src/popup.html')})",
    )
    const popup = resolve(addon, 'src/popup.html')
    const html = await readFile(popup, 'utf8')
    await writeFile(
      popup,
      html.replace(
        '</body>',
        '<script type="module" src="./verify.js"></script></body>',
      ),
    )
    await cp('tests/firefox-extension.mjs', resolve(addon, 'src/verify.js'))
    const original = await driver.getWindowHandle()
    assert.equal(
      await driver.installAddon(addon, true),
      manifest.browser_specific_settings.gecko.id,
    )
    const tab = await driver.wait(
      async () =>
        (await driver.getAllWindowHandles()).find((tab) => tab !== original),
      10000,
    )
    await driver.switchTo().window(tab)
    const result = await driver.wait(
      async () => new URL(await driver.getCurrentUrl()).hash,
      20000,
    )
    assert.equal(decodeURIComponent(result), '#verified')
    console.log(
      'Installed Firefox extension verified both shortcuts after reload',
    )
  } finally {
    await rm(addon, { force: true, recursive: true })
  }
}

let fixture
try {
  const capabilities = await driver.getCapabilities()
  console.log(capabilities.getBrowserName(), capabilities.getBrowserVersion())
  fixture = await servePopup(target)
  await driver.get(fixture.url)
  await check("document.activeElement?.matches('[role=combobox]')")
  await (await find('[role=combobox]')).sendKeys('fuzzy')
  await find('[role=option][aria-selected=true]')
  await (await find('[aria-controls=tabs]')).sendKeys(' :')
  await check("document.activeElement?.matches('[aria-controls=choices]')")
  await (await find('[aria-controls=choices]')).sendKeys('here', Key.RETURN)
  await find('button[aria-label="Remove filter · This window"]')
  await check("document.activeElement?.value==='fuzzy'")
  await (await find('[aria-controls=tabs]')).sendKeys(Key.ESCAPE)
  await check(`!document.querySelector('button[aria-label^="Remove filter"]')`)
  await click('footer > span')
  await check("document.activeElement?.matches('[aria-controls=tabs]')")
  await click('button[name=filters]')
  await click('#palette-help')
  await check("document.activeElement?.matches('[aria-controls=choices]')")
  await (await find('[aria-controls=choices]')).sendKeys(Key.ESCAPE)
  await (await find('[aria-controls=tabs]')).sendKeys(Key.TAB)
  await check("document.activeElement?.matches('[aria-controls=choices]')")
  await click('button[name=markTab]')
  await check(
    "document.querySelector('button[name=actions]')?.textContent.includes('1')",
  )
  await click('button[name=actions]')
  await click('button[name=closeTabs]')
  await check(
    "document.querySelector('h1')?.textContent==='Review before closing'",
  )
  await click('header button')
  await check("document.activeElement?.matches('[role=combobox]')")
  await click('footer button')
  await find('input[name=theme]')
  assert.equal((await driver.findElements(By.css('main select'))).length, 0)
  await option('theme', 'dark')
  await option('language', 'es')
  await check(
    "document.documentElement.matches('html.dark[lang=es]') && document.querySelector('h1')?.textContent==='Configuración'",
  )
  await check("getComputedStyle(document.documentElement).colorScheme==='dark'")
  await screen('appearance')
  await driver.executeScript(
    "document.documentElement.style.fontSize='200%'; document.querySelector('main').style.width='320px'",
  )
  await check("document.querySelector('main').scrollWidth<=320")
  await driver.executeScript(
    "document.documentElement.style.fontSize=''; document.querySelector('main').style.width=''",
  )
  await click('nav button:nth-child(2)')
  await option('scope', 'current')
  await option('order', 'browser')
  await option('ranking', 'frequent')
  await check(
    "document.querySelector('header output').textContent==='Guardado'",
  )
  await screen('search')
  await click('nav button:nth-child(3)')
  await find('input[name=tabMode]')
  if (target === 'firefox') {
    await click('button[name=quickSwitch]')
    await option('modifier', 'Alt+Shift')
    const key = await find('input[name=shortcutKey]')
    await key.clear()
    await key.sendKeys('y')
    await screen('edit')
    await click('button[type=submit]')
    await check(
      "document.querySelector('main form')===null && document.querySelector('main').innerText.includes('Atajo guardado')",
    )
    const assigned = await driver.executeAsyncScript(
      'const done=arguments[0]; browser.commands.getAll().then(done)',
    )
    assert.equal(
      assigned.find((item) => item.name === 'quick-switch').shortcut,
      'Alt+Shift+Y',
    )
  } else {
    await check("document.querySelector('main').innerText.includes('Safari')")
    assert.equal(
      (await driver.findElements(By.css('button[name=quickSwitch]'))).length,
      0,
    )
  }
  await screen('keyboard')
  await click('header button')
  assert.equal(
    await (await find('[role=combobox]')).getAttribute('value'),
    'fuzzy',
  )
  await driver.navigate().refresh()
  await check("document.documentElement.matches('html.dark[lang=es]')")
  await click('footer button')
  await click('nav button:nth-child(2)')
  for (const name of ['scope', 'order'])
    assert.ok(
      (await (
        await find(`input[name=${name}]:checked`)
      ).getAttribute('value')) === (name === 'scope' ? 'current' : 'browser'),
    )
  await find('input[name=ranking][value=frequent]:checked')
  await click('nav button:first-child')
  await option('language', 'en')
  await option('theme', 'light')
  await check("document.documentElement.matches('html.light[lang=en]')")
  await (await find('header button')).sendKeys(Key.ESCAPE)
  await find('[role=combobox]')
  console.log(`${target} popup checks passed`)
  if (target === 'firefox') await testInstalledAddon()
} catch (error) {
  console.error(
    await driver
      .executeScript('return document.body?.innerText')
      .catch(() => null),
  )
  throw error
} finally {
  fixture?.close()
  await driver.quit()
}
