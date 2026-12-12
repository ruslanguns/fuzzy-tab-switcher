import assert from 'node:assert/strict'

export async function checkAccessibility(page, selector = 'html') {
  const violations = await page.evaluate(async (selector) => {
    const { violations } = await window.axe.run(
      selector === 'html' ? document : document.querySelector(selector),
      {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
        },
      },
    )
    return violations.map((v) => [
      v.id,
      v.nodes.map((n) => [n.target, n.failureSummary]),
    ])
  }, selector)
  assert.deepEqual(violations, [], page.url() + JSON.stringify(violations))

  // Axe's text checks don't cover the indicator for keyboard selection.
  const markers = await page
    .locator(`${selector} main [role=option][aria-selected=true]:visible`)
    .evaluateAll((options) => {
      const { Color, flattenColors, getContrast } = window.axe.commons.color
      const color = (css) => new Color().parseString(css)
      return options.map((option) => {
        const style = getComputedStyle(option)
        const marker = getComputedStyle(option, '::before')
        const edge = color(marker.backgroundColor)
        const surface = color(
          getComputedStyle(option.closest('main')).backgroundColor,
        )
        // The native popup can composite over a light or dark window.
        const ratios = ['white', 'black'].flatMap((base) => {
          const panel = flattenColors(surface, color(base))
          const fill = flattenColors(color(style.backgroundColor), panel)
          return [getContrast(fill, edge), getContrast(panel, edge)]
        })
        return {
          id: option.id,
          width: Number.parseFloat(marker.width),
          height: Number.parseFloat(marker.height),
          contrast: Math.min(...ratios),
        }
      })
    })
  for (const marker of markers) {
    assert.ok(
      marker.width >= 3 && marker.height >= 16 && marker.contrast >= 3,
      `Selection marker contrast: ${JSON.stringify(marker)}`,
    )
  }
}
