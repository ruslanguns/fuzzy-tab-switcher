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
}
