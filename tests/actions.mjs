import assert from 'node:assert/strict'
import { checkAccessibility } from './accessibility.mjs'

export async function checkActions(page, worker) {
  const input = page.getByRole('combobox')
  const action = (name) => page.locator(`button[name=${name}]`).click()
  const button = (name) => page.getByRole('button', { name })
  const screen = async (name) => {
    await checkAccessibility(page)
    if (process.env.FTS_SCREENSHOTS)
      await page
        .locator('main')
        .screenshot({ path: `output/playwright/${name}.png` })
  }
  const back = async () => {
    await page.keyboard.press('Escape')
    await input.waitFor()
  }
  await input.fill('project')
  await input.press('ArrowDown')
  const selected = await input.getAttribute('aria-activedescendant')
  await input.press('Tab')
  await page.keyboard.press('ArrowDown')
  assert.equal(
    await input.getAttribute('aria-activedescendant'),
    'choice-pinTab',
  )
  await page.keyboard.press('PageDown')
  assert.notEqual(
    await input.getAttribute('aria-activedescendant'),
    'choice-pinTab',
  )
  await page.keyboard.type('pin')
  assert.equal(
    await input.getAttribute('aria-activedescendant'),
    'choice-pinTab',
  )
  await page.keyboard.press('Escape')
  assert.equal(await input.getAttribute('aria-activedescendant'), selected)
  await page.keyboard.type(' :')
  await screen('filters')
  await page.keyboard.type('this window')
  await page.keyboard.press('Enter')
  await button(/Remove filter · This window/).waitFor()
  assert.equal(await input.inputValue(), 'project')
  assert.equal(await page.getByRole('option').count(), 3)
  await screen('filtered')
  await page.keyboard.press('Escape')
  await input.fill('')
  await page.keyboard.type(':aud')
  await page.keyboard.press('Enter')
  await button(/Remove filter · Playing audio/).waitFor()
  await page.keyboard.press('Backspace')
  assert.equal(await button(/Remove filter/).count(), 0)
  await page.keyboard.type('>settings')
  await page.keyboard.press('Enter')
  await button('Keyboard').waitFor()
  await back()
  await page.keyboard.type('>keyboard')
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Keyboard', pressed: true }).waitFor()
  await back()
  await page.keyboard.type(':history docs')
  await page.keyboard.press('Enter')
  await button(/Allow · History/).waitFor()
  await back()
  await input.fill('docs project !issues :here')
  assert.equal(await page.getByRole('option').count(), 1)
  const footer = page.locator('footer')
  const height = (await footer.boundingBox()).height
  await input.press('Control+Space')
  await footer.locator('[name=actions]').getByText('1').waitFor()
  assert.equal((await footer.boundingBox()).height, height)
  await input.press('Tab')
  await page
    .locator('button[name=clearMarks],button[name=markTab]')
    .first()
    .waitFor()
  await screen('actions')
  await action('pinTab')
  await input.fill('docs :pinned')
  await page.getByRole('option').waitFor()
  await action('actions')
  await action('closeTabs')
  assert.ok(await button(/Confirm closure/).isDisabled())
  await back()
  await action('actions')
  await action('pinTab')
  await page.getByRole('option').waitFor({ state: 'detached' })
  await input.press('Escape')
  await input.fill('project')
  await input.press('Control+ArrowDown')
  await button(/Remove filter · Recently used/).waitFor()
  await input.press('Escape')
  assert.equal(await input.inputValue(), 'project')
  await input.press('Control+Space')
  await input.press('ArrowDown')
  await input.press('Control+Space')
  await action('actions')
  await action('closeTabs')
  await button(/Confirm closure · 2/).waitFor()
  await screen('close-review')
  await back()
  await input.press('Escape')
  await input.fill('project docs')
  await action('actions')
  await action('duplicateTab')
  await input.fill('docs :duplicates')
  await page.getByRole('option').nth(1).waitFor()
  await action('actions')
  await page.bringToFront()
  await action('cleanDuplicates')
  await button(/Confirm closure · 1/).click()
  await input.waitFor()
  await page.getByRole('option').first().waitFor({ state: 'detached' })
  await input.press('Escape')
  await input.fill('docs')
  const docs = page.getByRole('option').filter({ hasText: 'docs.test' })
  assert.equal(await docs.count(), 1)
  await action('actions')
  await action('workspaces')
  await page.getByRole('textbox', { name: 'Workspace name' }).fill('Review')
  await screen('workspaces')
  await button('Save workspace').click()
  const saved = button(/Review · 3/)
  await page
    .getByRole('button', { name: 'Current window', pressed: true })
    .waitFor()
  await saved.click()
  await button('Open missing tabs').click()
  await page.getByText('Done', { exact: true }).waitFor()
  await page
    .getByRole('button', { name: 'Current window', pressed: true })
    .waitFor()
  await saved.click()
  await button('Delete workspace').click()
  await button(/Confirm deletion/).click()
  await saved.waitFor({ state: 'detached' })
  assert.equal(
    await worker.evaluate(
      async () =>
        Object.keys(await chrome.storage.local.get(null)).filter((key) =>
          key.startsWith('fts_space_'),
        ).length,
    ),
    0,
  )
  await back()
  await input.fill(':history docs')
  await input.press('Enter')
  await button(/Allow · History/).waitFor()
  await screen('sources')
  assert.equal(
    await worker.evaluate(() =>
      chrome.permissions.contains({ permissions: ['history'] }),
    ),
    false,
  )
  await back()
  await input.fill(':web test')
  await input.press('Enter')
  await button('Web search engine').click()
  await page.locator('input[name=engine][value=duckduckgo] + span').click()
  await back()
  await input.press('Enter')
  await button('Search with DuckDuckGo').waitFor()
  await screen('web')
  await back()
  await button('Settings').click()
  await button('Keyboard').click()
  const shortcut = button(/Mute · Not assigned/i)
  await shortcut.click()
  await page.keyboard.press('Alt+Shift+M')
  await button(/Mute · Alt\+Shift\+M/i).waitFor()
  await back()
  await input.fill('design')
  await input.press('Alt+Shift+M')
  await input.fill('design :muted')
  await page.getByRole('option').waitFor()
  await input.press('Alt+Shift+M')
  await page.getByRole('option').waitFor({ state: 'detached' })
  await input.press('Escape')
  await input.fill('project')
  console.log(
    'Search, mark, pin, mute, duplicate, close, permissions, shortcuts and workspaces passed',
  )
}
