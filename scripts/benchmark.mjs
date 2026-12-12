import { prepareTab, searchTabs } from '../src/core/search.ts'

const queries = ['', 'git', 'ghpr', 'review', 'tab-42', 'aaaz']
for (const size of [100, 500, 1000, 5000]) {
  const tabs = Array.from({ length: size }, (_, id) =>
    prepareTab({
      id,
      title: `Review pull request ${id} · Project docs | GitHub`,
      url: `https://github.test/project/pull/${id}?tab=files`,
    }),
  )
  const samples = []
  for (let pass = 0; pass < 25; pass++) {
    for (const query of queries) {
      const start = performance.now()
      searchTabs(tabs, query, {})
      if (pass >= 5) samples.push(performance.now() - start)
    }
  }
  samples.sort((a, b) => a - b)
  const percentile = (fraction) =>
    samples[Math.ceil(samples.length * fraction) - 1].toFixed(2)
  console.log(
    `${size} tabs — median ${percentile(0.5)} ms, p95 ${percentile(0.95)} ms`,
  )
}
