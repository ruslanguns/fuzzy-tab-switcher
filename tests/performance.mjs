import { resolve } from 'node:path'
import { chromium } from 'playwright'

const extension = resolve('dist/chrome')
const context = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: [
    `--disable-extensions-except=${extension}`,
    `--load-extension=${extension}`,
  ],
})
try {
  const worker =
    context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'))
  for (const size of [100, 500, 1000, 5000]) {
    const page = await context.newPage()
    page.on('pageerror', console.error)
    await page.addInitScript((size) => {
      chrome.tabs.query = (_, done) => {
        const items = Array.from({ length: size }, (_, id) => ({
          id,
          index: id,
          windowId: 1,
          title: `Review pull request ${id} · Project docs | GitHub`,
          url: `https://github.test/project/pull/${id}?tab=files`,
        }))
        return done ? done(items) : Promise.resolve(items)
      }
    }, size)
    const samples = { open: [], type: [], scroll: [], palette: [] }
    for (let i = 0; i < Number(process.env.RUNS ?? 5); i++) {
      await page.goto(
        `chrome-extension://${new URL(worker.url()).hostname}/src/popup.html`,
      )
      await page.waitForSelector('[role=option]')
      const values = await page.evaluate(async () => {
        const frame = () =>
          new Promise((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => resolve(performance.now())),
            ),
          )
        const input = document.querySelector('[role=combobox]')
        const list = document.querySelector('[role=listbox]')
        const open = await frame()
        const type = [],
          scroll = []
        for (const value of ['g', 'git', 'git 45', 'review', '']) {
          const start = performance.now()
          input.value = value
          input.dispatchEvent(new Event('input', { bubbles: true }))
          type.push((await frame()) - start)
        }
        for (const ratio of [0.1, 0.5, 1, 0]) {
          const start = performance.now()
          list.scrollTop = list.scrollHeight * ratio
          scroll.push((await frame()) - start)
        }
        const beforePalette = performance.now()
        input.value = ':'
        input.dispatchEvent(new Event('input', { bubbles: true }))
        const palette = [(await frame()) - beforePalette]
        if (!document.activeElement?.matches('[aria-controls=choices]'))
          throw new Error('Filter picker did not receive focus')
        return { open: [open], type, scroll, palette }
      })
      for (const key of Object.keys(samples)) samples[key].push(...values[key])
    }
    console.log(
      size,
      Object.fromEntries(
        Object.entries(samples).map(([name, values]) => {
          values.sort((a, b) => a - b)
          return [
            name,
            [0.5, 0.95].map((p) =>
              Math.round(values[Math.ceil(values.length * p) - 1]),
            ),
          ]
        }),
      ),
    )
    await page.close()
  }
} finally {
  await context.close()
}
