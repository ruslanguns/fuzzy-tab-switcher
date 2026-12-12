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
  const outlines = await page
    .locator(`${selector} main [role=option][aria-selected=true]:visible`)
    .evaluateAll((options) => {
      const { Color, getContrast } = window.axe.commons.color
      const color = (css) => new Color().parseString(css)
      return options.map((option) => {
        const style = getComputedStyle(option)
        const edge = color(style.outlineColor)
        const surface = getComputedStyle(option.closest('main')).backgroundColor
        return {
          id: option.id,
          width: Number.parseFloat(style.outlineWidth),
          inside: getContrast(color(style.backgroundColor), edge),
          outside: getContrast(color(surface), edge),
        }
      })
    })
  for (const outline of outlines) {
    assert.ok(
      outline.width >= 2 && outline.inside >= 3 && outline.outside >= 3,
      `Selection outline contrast: ${JSON.stringify(outline)}`,
    )
  }
}
